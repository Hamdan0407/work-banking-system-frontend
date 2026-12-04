import { expect, test, type Page } from '@playwright/test';
import { loadEnv } from 'vite';

const env = loadEnv('development', process.cwd(), 'VITE_');
const authEmulator = 'http://127.0.0.1:9099';
const api = 'http://127.0.0.1:18081/api/v1/finance';
const password = 'LocalFinanceTest123!';

test.beforeEach(async ({ request }) => {
  await expect.poll(async () => {
    try { return (await request.get(`${authEmulator}/emulator/v1/projects/${env.VITE_FIREBASE_PROJECT_ID}/config`)).status(); }
    catch { return 0; }
  }, { timeout: 60_000 }).toBe(200);
});

async function verifiedUser(request: any) {
  const email = `finance-${crypto.randomUUID()}@example.test`;
  const key = env.VITE_FIREBASE_API_KEY;
  const created = await request.post(`${authEmulator}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${key}`, { data: { email, password, returnSecureToken: true } });
  expect(created.status()).toBe(200);
  const identity = await created.json();
  const sent = await request.post(`${authEmulator}/identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${key}`, { data: { requestType: 'VERIFY_EMAIL', idToken: identity.idToken } });
  expect(sent.status()).toBe(200);
  const codes = await (await request.get(`${authEmulator}/emulator/v1/projects/${env.VITE_FIREBASE_PROJECT_ID}/oobCodes`)).json();
  const code = codes.oobCodes.find((item: any) => item.email === email && item.requestType === 'VERIFY_EMAIL');
  expect(code).toBeTruthy();
  expect((await request.post(`${authEmulator}/identitytoolkit.googleapis.com/v1/accounts:update?key=${key}`, { data: { oobCode: new URL(code.oobLink).searchParams.get('oobCode') } })).status()).toBe(200);
  return email;
}

async function login(page: Page, email: string) {
  await page.goto('/');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in →' }).click();
  await expect(page.getByText('Your workspace is ready.')).toBeVisible({ timeout: 30_000 });
}

async function authorization(page: Page) {
  return { Authorization: `Bearer ${await page.evaluate(async () => (await import('/src/firebase.ts')).auth.currentUser!.getIdToken())}` };
}

test('Phase 4 real backend: financial records, filters, progress, reminders and two-user isolation', async ({ page, request, browser }) => {
  test.setTimeout(180_000);
  expect((await request.get(`${api}/transactions`)).status()).toBe(401);
  expect((await request.get(`${api}/transactions`, { headers: { Authorization: 'Bearer invalid' } })).status()).toBe(401);
  const emailA = await verifiedUser(request);
  await login(page, emailA);
  const headersA = await authorization(page);
  await page.getByRole('button', { name: 'Accounts' }).click();
  await page.getByRole('button', { name: 'Connect account' }).click();
  await page.getByLabel('Institution').selectOption('mock-horizon');
  await page.getByRole('button', { name: 'Consent and connect' }).click();
  await expect(page.getByText('Everyday savings')).toBeVisible();
  const original = await (await request.get(`${api}/transactions`, { headers: headersA })).json();
  expect(original.total).toBe(3);
  expect((await (await request.get(`${api}/transactions?search=Market&direction=DEBIT&pending=false&size=1`, { headers: headersA })).json()).total).toBe(1);
  expect((await request.get(`${api}/transactions?sort=invalid`, { headers: headersA })).status()).toBe(400);
  const grocery = original.items.find((item: any) => item.merchant === 'Market');
  expect(grocery).toBeTruthy();
  await page.getByRole('button', { name: 'Transactions & payments' }).click();
  await expect(page.getByRole('heading', { name: 'Financial management' })).toBeVisible();
  await expect(page.getByText('3 transactions')).toBeVisible();
  await page.getByPlaceholder('Merchant, description or reference').fill('Market');
  await expect(page.getByText('1 transactions')).toBeVisible();
  await page.getByLabel('Category for Market').selectOption('GROCERIES');
  await expect(page.getByText('Category saved.')).toBeVisible();
  const categorized = await (await request.get(`${api}/transactions?category=GROCERIES`, { headers: headersA })).json();
  expect(categorized.total).toBe(1);
  const january = await (await request.get(`${api}/summary?period=CUSTOM&from=2026-01-01&to=2026-01-31`, { headers: headersA })).json();
  expect(Number(january.income)).toBe(85000);
  expect(Number(january.expenses)).toBe(1240);
  expect(january.monthlyTotals.length).toBe(1);
  expect(january.accountTotals.length).toBe(2);
  const budget = await request.post(`${api}/budgets`, { headers: headersA, data: { category: 'GROCERIES', startMonth: '2026-01-01', limitAmount: 1000 } });
  expect(budget.status()).toBe(201);
  const budgetId = (await budget.json()).id;
  expect((await request.post(`${api}/budgets`, { headers: headersA, data: { category: 'GROCERIES', startMonth: '2026-01-01', limitAmount: 1000 } })).status()).toBe(409);
  const progress = (await (await request.get(`${api}/budgets`, { headers: headersA })).json())[0];
  expect(progress.progressState).toBe('EXCEEDED');
  expect(progress.percentUsed).toBe(124);
  const goal = await request.post(`${api}/goals`, { headers: headersA, data: { name: 'Emergency fund', targetAmount: 5000, targetDate: '2027-01-01' } });
  expect(goal.status()).toBe(201);
  const goalId = (await goal.json()).id;
  expect((await request.post(`${api}/goals/${goalId}/contributions`, { headers: headersA, data: { amount: 2000 } })).status()).toBe(201);
  expect((await (await request.get(`${api}/goals`, { headers: headersA })).json())[0].percentComplete).toBe(40);
  expect((await (await request.get(`${api}/goals/${goalId}/contributions`, { headers: headersA })).json()).length).toBe(1);
  const recurring = await request.post(`${api}/recurring`, { headers: headersA, data: { sourceTransactionId: grocery.id, merchant: 'Market', amount: 1240, frequency: 'MONTHLY', nextExpectedDate: '2026-02-15', status: 'ACTIVE' } });
  expect(recurring.status()).toBe(201);
  const recurringId = (await recurring.json()).id;
  expect((await request.post(`${api}/recurring/${recurringId}/advance`, { headers: headersA })).status()).toBe(200);
  expect((await (await request.get(`${api}/recurring`, { headers: headersA })).json())[0].nextExpectedDate).toBe('2026-03-15');
  const second = await browser.newContext();
  try {
    const pageB = await second.newPage();
    await login(pageB, await verifiedUser(request));
    const headersB = await authorization(pageB);
    expect((await (await request.get(`${api}/transactions`, { headers: headersB })).json()).total).toBe(0);
    expect((await (await request.get(`${api}/budgets`, { headers: headersB })).json()).length).toBe(0);
    expect((await (await request.get(`${api}/goals`, { headers: headersB })).json()).length).toBe(0);
    expect((await request.patch(`${api}/transactions/${grocery.id}/category`, { headers: headersB, data: { category: 'FOOD' } })).status()).toBe(404);
    expect((await request.patch(`${api}/budgets/${budgetId}`, { headers: headersB, data: { category: 'GROCERIES', startMonth: '2026-01-01', limitAmount: 5, status: 'ACTIVE' } })).status()).toBe(404);
    expect((await request.post(`${api}/goals/${goalId}/contributions`, { headers: headersB, data: { amount: 1 } })).status()).toBe(404);
    expect((await request.post(`${api}/recurring/${recurringId}/advance`, { headers: headersB })).status()).toBe(404);
  } finally { await second.close(); }
});

test('Phase 4 real backend: empty insights and planning controls in the browser', async ({ page, request }) => {
  test.setTimeout(150_000);
  await login(page, await verifiedUser(request));
  await page.getByRole('button', { name: 'Insights' }).click();
  await expect(page.getByText('No connected accounts.')).toBeVisible();
  await expect(page.getByText('No completed expenses in this period.')).toBeVisible();
  await page.getByRole('tab', { name: 'Budgets' }).click();
  await expect(page.getByText('No budgets yet.')).toBeVisible();
  await page.getByRole('combobox', { name: 'Category', exact: true }).selectOption('GROCERIES');
  await page.getByLabel('Monthly limit').fill('1000');
  await page.getByRole('button', { name: 'Create budget' }).click();
  await expect(page.getByText('Budget created.')).toBeVisible();
  await expect(page.getByText('ON_TRACK')).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Limit', exact: true }).fill('1500');
  await page.getByRole('button', { name: 'Save limit' }).click();
  await expect(page.getByText('Budget updated.')).toBeVisible();
  await page.getByRole('button', { name: 'Pause' }).click();
  await expect(page.getByText('PAUSED')).toBeVisible();
  await page.getByRole('tab', { name: 'Goals' }).click();
  await page.getByLabel('Goal name').fill('Emergency fund');
  await page.getByLabel('Target amount').fill('5000');
  await page.getByRole('button', { name: 'Create goal' }).click();
  await expect(page.getByText('Goal created.')).toBeVisible();
  await page.getByLabel('Add contribution').fill('2000');
  await page.getByRole('button', { name: 'Add', exact: true }).click();
  await expect(page.getByText('Contribution tracked.')).toBeVisible();
  await page.getByRole('button', { name: 'Contribution history' }).click();
  await expect(page.getByRole('button', { name: 'Remove' })).toBeVisible();
  await page.getByRole('tab', { name: 'Recurring' }).click();
  await page.getByLabel('Merchant').fill('Rent');
  await page.getByRole('spinbutton', { name: 'Amount', exact: true }).fill('750');
  await page.getByLabel('Next expected').fill('2027-01-01');
  await page.getByRole('button', { name: 'Add reminder' }).click();
  await expect(page.getByText('Reminder created.')).toBeVisible();
  await expect(page.getByText('Rent', { exact: true })).toBeVisible();
});
