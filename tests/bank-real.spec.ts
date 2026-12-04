import { expect, test, type Page } from '@playwright/test';
import { loadEnv } from 'vite';

const env = loadEnv('development', process.cwd(), 'VITE_');
const emulator = 'http://127.0.0.1:9099';
const api = 'http://127.0.0.1:18081/api/v1/bank';
const password = 'LocalBankTest123!';

async function verifiedAccount(request: any) {
  const email = `bank-${crypto.randomUUID()}@example.test`;
  const key = env.VITE_FIREBASE_API_KEY;
  const created = await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, { data: { email, password, returnSecureToken: true } });
  expect(created.status()).toBe(200);
  const identity = await created.json();
  const sent = await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${key}`, { data: { requestType: 'VERIFY_EMAIL', idToken: identity.idToken } });
  expect(sent.status()).toBe(200);
  const codes = await (await request.get(`${emulator}/emulator/v1/projects/${env.VITE_FIREBASE_PROJECT_ID}/oobCodes`)).json();
  const code = codes.oobCodes.find((entry: any) => entry.email === email && entry.requestType === 'VERIFY_EMAIL');
  expect(code).toBeTruthy();
  const oobCode = new URL(code.oobLink).searchParams.get('oobCode');
  expect((await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:update?key=${key}`, { data: { oobCode } })).status()).toBe(200);
  return email;
}
async function login(page: Page, email: string) {
  await page.goto('/');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in →' }).click();
  await expect(page.getByText('Your workspace is ready.')).toBeVisible({ timeout: 30_000 });
}
async function token(page: Page) {
  return page.evaluate(async () => (await import('/src/firebase.ts')).auth.currentUser!.getIdToken());
}
async function connect(page: Page, institution: string) {
  await page.getByRole('button', { name: 'Connect account' }).click();
  await page.getByLabel('Institution').selectOption(institution);
  await page.getByRole('button', { name: 'Consent and connect' }).click();
}

test('real Java API mock-bank journey, errors and workspace isolation', async ({ page, request, browser }) => {
  test.setTimeout(180_000);
  const health = await request.get('http://127.0.0.1:18081/actuator/health/readiness');
  expect(health.status()).toBe(200);
  expect((await request.get(`${api}/accounts`)).status()).toBe(401);
  expect((await request.get(`${api}/accounts`, { headers: { Authorization: 'Bearer invalid' } })).status()).toBe(401);
  await expect.poll(async () => {
    try { return (await request.get(`${emulator}/emulator/v1/projects/${env.VITE_FIREBASE_PROJECT_ID}/config`)).status(); }
    catch { return 0; }
  }, { timeout: 60_000 }).toBe(200);
  const emailA = await verifiedAccount(request);
  await login(page, emailA);
  const bearerA = `Bearer ${await token(page)}`;
  const headersA = { Authorization: bearerA };
  expect((await request.post(`${api}/sessions`, { headers: headersA, data: { institutionId: 'unknown-bank' } })).status()).toBe(400);
  expect((await request.get(`${api}/transactions?limit=101`, { headers: headersA })).status()).toBe(400);
  await page.getByRole('button', { name: 'Accounts' }).click();
  await connect(page, 'mock-horizon');
  await expect(page.getByText('Everyday savings')).toBeVisible();
  await expect(page.getByText('₹1,28,450.50')).toBeVisible();
  const connections = await (await request.get(`${api}/connections`, { headers: headersA })).json();
  const id = connections.find((item: any) => item.institutionId === 'mock-horizon').id;
  await page.getByRole('button', { name: 'Sync', exact: true }).first().click();
  expect((await request.post(`${api}/connections/${id}/sync`, { headers: headersA })).status()).toBe(200);
  expect((await (await request.get(`${api}/transactions`, { headers: headersA })).json()).length).toBe(3);
  await page.getByRole('button', { name: 'Transactions & payments' }).click();
  await expect(page.getByText('Salary · 2026-01-15 · INCOME', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Accounts' }).click();
  await connect(page, 'mock-failure');
  await expect(page.getByText('Sync: FAILED')).toBeVisible();
  await connect(page, 'mock-expired');
  await expect(page.getByText('EXPIRED · Sync: FAILED')).toBeVisible();
  const second = await browser.newContext();
  try {
    const pageB = await second.newPage();
    const emailB = await verifiedAccount(request);
    await login(pageB, emailB);
    const headersB = { Authorization: `Bearer ${await token(pageB)}` };
    expect((await (await request.get(`${api}/accounts`, { headers: headersB })).json()).length).toBe(0);
    expect((await (await request.get(`${api}/transactions`, { headers: headersB })).json()).length).toBe(0);
    expect((await request.post(`${api}/connections/${id}/sync`, { headers: headersB })).status()).toBe(409);
    expect((await request.delete(`${api}/connections/${id}`, { headers: headersB })).status()).toBe(404);
  } finally { await second.close(); }
  await page.getByRole('button', { name: 'Disconnect' }).first().click();
  await expect(page.getByText('Everyday savings')).toHaveCount(0);
  await page.getByRole('button', { name: 'Reconnect' }).first().click();
  await page.getByRole('button', { name: 'Consent and connect' }).click();
  await expect(page.getByText('Everyday savings')).toBeVisible();
  expect((await (await request.get(`${api}/transactions`, { headers: headersA })).json()).length).toBe(3);
});

test('local payment, transfer and card lifecycle through the authenticated Java API', async ({page,request,browser}) => {
  test.setTimeout(180000);
  await expect.poll(async()=>{try{return (await request.get(emulator+'/emulator/v1/projects/'+env.VITE_FIREBASE_PROJECT_ID+'/config')).status();}catch{return 0;}},{timeout:60000}).toBe(200);
  await login(page,await verifiedAccount(request));
  await page.getByRole('button',{name:'Accounts',exact:true}).click();
  await connect(page,'mock-horizon');
  await expect(page.getByText('Everyday savings')).toBeVisible();
  const url='http://127.0.0.1:18081/api/v1/demo/';
  const headers={Authorization:'Bearer '+await token(page)};
  const post=async(path:string,data:object,expected=200)=>{
    const res=await request.post(url+path,{headers,data});expect(res.status()).toBe(expected);return expected===200?res.json():null;
  };
  const read=async(path:string)=>(await request.get(url+path,{headers})).json();
  const accounts=await read('methods');
  const merchant=await post('recipients',{label:'Demo books'});
  const destination=await post('recipients',{label:'My savings',destination:accounts[1].id});
  const make=async(kind:string,scenario:string,amount='10.50')=>{
    const data={kind,scenario,requestKey:crypto.randomUUID(),source:accounts[0].id,recipient:kind==='PAYMENT'?merchant.id:destination.id,amount,currency:'INR',note:'Local test'};
    const intent=await post('operations',data);expect((await post('operations',data)).id).toBe(intent.id);return 'operations/'+intent.id;
  };
  for(const kind of ['PAYMENT','TRANSFER']){
    for(const scenario of ['SUCCESS','FAILURE','INVALID_RECIPIENT','PENDING','TIMEOUT']){
      const path=await make(kind,scenario);
      const status=scenario==='SUCCESS'?'SUCCESS':['PENDING','TIMEOUT'].includes(scenario)?'PENDING':'FAILED';
      expect((await post(path+'/confirm',{})).status).toBe(status);
      expect((await post(path+'/confirm',{})).status).toBe(status);
      if(status==='PENDING')expect((await post(path+'/cancel',{})).status).toBe('CANCELLED');
      if(kind==='PAYMENT'&&status==='SUCCESS')expect((await post(path+'/refund',{})).status).toBe('REFUNDED');
    }
    const path=await make(kind,'SUCCESS','999999999');
    expect((await post(path+'/confirm',{})).status).toBe('FAILED');
    expect((await read('operations?kind='+kind)).length).toBe(6);
  }
  await page.getByRole('button',{name:'Transactions & payments'}).click();
  const desk=page.locator('section').filter({has:page.getByRole('heading',{name:'Simulated payments and transfers'})}).last();
  for(const kind of ['PAYMENT','TRANSFER']){
    await desk.getByRole('combobox',{name:'Operation'}).selectOption(kind);
    await desk.getByRole('combobox',{name:'Source account'}).selectOption(accounts[0].id);
    await desk.getByRole('combobox',{name:'Pay to'}).selectOption(kind==='PAYMENT'?merchant.id:destination.id);
    await desk.getByRole('spinbutton',{name:'Amount ₹'}).fill('2.50');
    await desk.getByRole('button',{name:'Review',exact:true}).click();
    const review=desk.locator('article');
    await expect(review).toContainText('REVIEW');
    await review.getByRole('button',{name:'confirm',exact:true}).click();
    await expect(review).toContainText('SUCCESS');
    if(kind==='PAYMENT'){
      await review.getByRole('button',{name:'refund',exact:true}).click();
      await expect(review).toContainText('REFUNDED');
    }
  }
  await page.getByRole('button',{name:'Cards',exact:true}).click();
  const debit=page.locator('article').filter({hasText:'DEBIT'});
  await expect(debit.getByRole('heading')).toContainText('••••');
  page.on('dialog',dialog=>dialog.accept());
  for(const action of ['FREEZE','UNFREEZE','LOST','REPLACE']){
    await debit.getByRole('button',{name:action,exact:true}).click();
    await expect(debit.getByText('Card updated.')).toHaveCount(0);
    await expect(page.getByRole('status').filter({hasText:'Card updated.'})).toBeVisible();
  }
  const cards=await read('cards');
  expect(cards.length).toBe(2);
  await post('cards/'+cards[0].id,{confirmed:true,action:'CONTROLS',online:true,contactless:false,international:false,limit:1000});
  expect((await read('cards/'+cards[0].id)).online).toBe(true);
  const other=await browser.newContext();
  try {
    const b=await other.newPage();await login(b,await verifiedAccount(request));
    const foreign={Authorization:'Bearer '+await token(b)};
    const payment=(await read('operations?kind=PAYMENT'))[0].id;
    for(const path of ['operations/'+payment,'cards/'+cards[0].id,'cards/'+cards[0].id+'/activity']){
      expect((await request.get(url+path,{headers:foreign})).status()).toBe(404);
      expect((await request.get(url+path)).status()).toBe(401);
    }
    for(const action of ['confirm','cancel','refund']){
      expect((await request.post(url+'operations/'+payment+'/'+action,{headers:foreign,data:{}})).status()).toBe(404);
    }
    for(const action of ['FREEZE','UNFREEZE','CONTROLS','LOST','STOLEN','REPLACE']){
      expect((await request.post(url+'cards/'+cards[0].id,{headers:foreign,data:{action,confirmed:true}})).status()).toBe(404);
    }
    expect((await request.post(url+'methods/'+accounts[0].id+'/receive-code',{headers:foreign,data:{}})).status()).toBe(404);
    expect((await request.post(url+'recipients',{headers:foreign,data:{label:'Foreign account',destination:accounts[0].id}})).status()).toBe(404);
    await b.getByRole('button',{name:'Accounts',exact:true}).click();
    await connect(b,'mock-river');
    await expect(b.getByText('₹45,321.50')).toBeVisible();
    const receiving=(await (await request.get(url+'methods',{headers:foreign})).json())[0];
    const receiveCode=(await (await request.post(url+'methods/'+receiving.id+'/receive-code',{headers:foreign,data:{}})).json()).code;
    const peer=await post('recipients',{label:'Second emulator user',receiveCode});
    const peerTransfer=await post('operations',{kind:'TRANSFER',scenario:'SUCCESS',requestKey:crypto.randomUUID(),source:accounts[0].id,recipient:peer.id,amount:'8.50',currency:'INR',note:'Peer transfer'});
    expect((await post('operations/'+peerTransfer.id+'/confirm',{})).status).toBe('SUCCESS');
    expect(Number((await (await request.get(url+'methods',{headers:foreign})).json())[0].amount)).toBe(Number(receiving.amount)+8.5);
    expect((await request.post(url+'cards/'+cards[0].id,{headers:foreign,data:{action:'FREEZE',confirmed:true}})).status()).toBe(404);
  }finally{await other.close();}
});

test('local guidance scopes answers, observations, risk reviews and audits to the workspace', async ({page,request,browser})=>{
  test.setTimeout(180000);
  await expect.poll(async()=>{try{return (await request.get(emulator+'/emulator/v1/projects/'+env.VITE_FIREBASE_PROJECT_ID+'/config')).status();}catch{return 0;}},{timeout:60000}).toBe(200);
  await login(page,await verifiedAccount(request));
  const base='http://127.0.0.1:18081/api/v1';
  const headers={Authorization:'Bearer '+await token(page)};
  const post=async(path:string,data:object)=>{
    const result=await request.post(base+path,{headers,data});expect(result.ok()).toBeTruthy();return result.json();
  };
  expect((await request.post(base+'/guidance/assistant',{data:{question:'SUMMARY'}})).status()).toBe(401);
  await page.getByRole('button',{name:'Accounts',exact:true}).click();
  await connect(page,'mock-horizon');
  await expect(page.getByText('Everyday savings')).toBeVisible();
  const account=(await (await request.get(base+'/demo/methods',{headers})).json())[0];
  const merchant=await post('/demo/recipients',{label:'Test merchant'});
  for(const scenario of ['SUCCESS','FAILURE','FAILURE','FAILURE']){
    const op=await post('/demo/operations',{kind:'PAYMENT',source:account.id,recipient:merchant.id,scenario,currency:'INR',amount:'17.50',requestKey:crypto.randomUUID()});
    await post('/demo/operations/'+op.id+'/confirm',{});
  }
  await page.getByRole('button',{name:'Insights',exact:true}).click();
  const panel=page.getByRole('region',{name:'Financial assistant'});
  await panel.getByRole('button',{name:'Ask assistant'}).click();
  await expect(panel.getByLabel('Assistant response')).toContainText('17.50');
  await panel.getByLabel('Financial question').fill('Transfer money now');
  await panel.getByRole('button',{name:'Ask assistant'}).click();
  await expect(panel.getByRole('alert')).toContainText('Unsupported financial question');
  const observation=panel.locator('article').filter({hasText:'FAILED ATTEMPTS'});
  await observation.getByRole('button',{name:'Dismiss'}).click();
  await expect(observation).toHaveCount(0);
  await page.getByRole('button',{name:'Security & settings',exact:true}).click();
  const review=page.getByRole('region',{name:'Security review'});
  await expect(review).toContainText('MFA not configured');
  const indicator=review.locator('article').filter({hasText:'FAILED SEQUENCE'}).first();
  await indicator.getByRole('button',{name:'Recognized'}).click();
  await expect(indicator).toContainText('REVIEWED');
  await indicator.getByRole('button',{name:'Mark suspicious'}).click();
  await expect(indicator).toContainText('CONFIRMED BY USER');
  await expect(review).toContainText('RISK CONFIRMED BY USER');
  const risk=(await (await request.get(base+'/guidance/risks',{headers})).json())[0];
  const other=await browser.newContext();
  try{
    const p=await other.newPage();await login(p,await verifiedAccount(request));
    const h={Authorization:'Bearer '+await token(p)};
    expect((await (await request.get(base+'/guidance/risks',{headers:h})).json()).length).toBe(0);
    expect((await (await request.get(base+'/guidance/insights',{headers:h})).json()).length).toBe(0);
    expect((await request.post(base+'/guidance/risks/'+risk.id+'/review',{headers:h,data:{status:'DISMISSED'}})).status()).toBe(404);
    expect((await (await request.get(base+'/guidance/events?action=PAYMENT_SUCCESS',{headers:h})).json()).length).toBe(0);
    expect((await (await request.post(base+'/guidance/assistant',{headers:h,data:{question:'SPENDING'}})).json()).incomplete).toBe(true);
  }finally{await other.close();}
});

test('emulator observes pre-auth requests and exposes only sanitized target-scoped events', async ({ page, request }) => {
  test.setTimeout(120_000);
  const project = env.VITE_FIREBASE_PROJECT_ID;
  await expect.poll(async () => {
    try { return (await request.get(emulator + '/emulator/v1/projects/' + project + '/config')).status(); }
    catch { return 0; }
  }, { timeout: 60_000 }).toBe(200);
  const a = await verifiedAccount(request);
  const b = await verifiedAccount(request);
  const accountApi = emulator + '/identitytoolkit.googleapis.com/v1/accounts:';
  const call = (op: string, data: object) => request.post(accountApi + op + '?key=local', { data });
  expect((await call('signInWithPassword', { email: a, password: crypto.randomUUID() })).status()).toBe(400);
  expect((await call('sendOobCode', { email: a, requestType: 'PASSWORD_RESET' })).status()).toBe(200);
  const feed = 'http://127.0.0.1:18081/api/v1/guidance/events';
  expect((await request.post(feed, { data: { event_type: 'FAILED_SIGN_IN' } })).status()).toBe(401);
  await login(page, a);
  const headers = { Authorization: 'Bearer ' + await token(page) };
  await expect.poll(async () => (await (await request.get(feed, { headers })).json()).filter(
    (row: {actor_kind: string}) => row.actor_kind === 'LOCAL_AUTH_EMULATOR').length).toBe(3);
  const rows = (await (await request.get(feed, { headers })).json()).filter(
    (row: {actor_kind: string}) => row.actor_kind === 'LOCAL_AUTH_EMULATOR');
  expect(rows).toHaveLength(3);
  for (const [event_type, outcome] of [
    ['FAILED_SIGN_IN','REJECTED'], ['EMAIL_VERIFICATION_REQUEST','REQUESTED'], ['PASSWORD_RESET_REQUEST','REQUESTED']
  ]) {
    expect(rows).toContainEqual({event_type, outcome, resource_type:'AUTH_ACCOUNT', reference:null,
      actor_kind:'LOCAL_AUTH_EMULATOR', occurred_at:expect.any(String)});
  }
  await page.getByRole('button',{name:'Security & settings',exact:true}).click();
  await expect(page.getByRole('region',{name:'Security review'})).toContainText('FAILED SIGN IN · REJECTED · Local Auth Emulator');
  const second = await call('signInWithPassword',{email:b,password,returnSecureToken:true});
  expect(second.status()).toBe(200);
  const other = {Authorization:'Bearer '+(await second.json()).idToken};
  // Login provisions B's own workspace through the same application endpoint used by the UI.
  const secondPage = await page.context().browser()!.newPage();
  try {
    await login(secondPage,b);
    const response = await request.get(feed,{headers:other});
    expect(response.status()).toBe(200);
    const local = (await response.json()).filter((row:{actor_kind:string}) => row.actor_kind === 'LOCAL_AUTH_EMULATOR');
    expect(local.map((row:{event_type:string}) => row.event_type)).toEqual(['EMAIL_VERIFICATION_REQUEST']);
  } finally { await secondPage.close(); }
});
