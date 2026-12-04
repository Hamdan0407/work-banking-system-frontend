import { expect, test } from '@playwright/test';
import { loadEnv } from 'vite';

const projectId = loadEnv('development', process.cwd(), 'VITE_').VITE_FIREBASE_PROJECT_ID;
const apiKey = loadEnv('development', process.cwd(), 'VITE_').VITE_FIREBASE_API_KEY;
const emulator = 'http://127.0.0.1:9099';
const password = 'LocalTestPass123!';

test('verified user reaches private workspace, persists through refresh, and loses access on expiry', async ({ page, request }) => {
  test.setTimeout(120_000);
  page.on('response', async response => {
    if (!response.url().includes('accounts:signInWithPassword')) return;
    const body = await response.json().catch(() => ({}));
    console.log('Browser sign-in origin', new URL(response.url()).origin, 'status', response.status(), 'Firebase error code', body?.error?.message || 'none');
  });
  await expect.poll(async () => {
    try { return (await request.get(`${emulator}/emulator/v1/projects/${projectId}/config`)).status(); }
    catch { return 0; }
  }, { timeout: 60_000 }).not.toBe(0);
  const email = `verified-${Date.now()}@example.test`;
  const register = await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:signUp?key=${apiKey}`, {
    data: { email, password, returnSecureToken: true },
  });
  expect(register.ok()).toBeTruthy();
  const account = await register.json();
  const link = await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:sendOobCode?key=${apiKey}`, {
    data: { requestType: 'VERIFY_EMAIL', idToken: account.idToken },
  });
  expect(link.ok()).toBeTruthy();
  const codesResponse = await request.get(`${emulator}/emulator/v1/projects/${projectId}/oobCodes`);
  expect(codesResponse.ok()).toBeTruthy();
  const codes = (await codesResponse.json()).oobCodes || [];
  const verification = codes.find((entry: { email: string; requestType: string }) => entry.email === email && entry.requestType === 'VERIFY_EMAIL');
  const oobCode = new URL(verification.oobLink).searchParams.get('oobCode');
  expect(oobCode).toBeTruthy();
  const verify = await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:update?key=${apiKey}`, {
    data: { oobCode },
  });
  expect(verify.ok()).toBeTruthy();
  const checkSignIn = await request.post(`${emulator}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=${apiKey}`, {
    data: { email, password, returnSecureToken: true },
  });
  console.log('Emulator project', projectId, 'email pattern', 'verified-*@example.test', 'signup', register.status(), 'verify', verify.status(), 'signin', checkSignIn.status());
  if (!checkSignIn.ok()) console.log('Firebase error code', (await checkSignIn.json()).error?.message || 'unknown');
  expect(checkSignIn.status()).toBe(200);

  const workspaces = new Map<string, string>();
  let expire = false;
  await page.route('http://localhost:18081/api/v1/**', async route => {
    const token = route.request().headers().authorization?.split(' ')[1];
    if (!token || expire) return route.fulfill({ status: 401, body: '{}' });
    const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    const uid = claims.user_id || claims.sub;
    if (!uid) return route.fulfill({ status: 401, body: '{}' });
    if (!workspaces.has(uid)) workspaces.set(uid, `workspace-${uid}`);
    const path = new URL(route.request().url()).pathname;
    const body = path.endsWith('/workspace') ? { workspaceId: workspaces.get(uid), createdAt: new Date().toISOString(), mode: 'simulation' }
      : path.endsWith('/profile') ? { displayName: 'Customer' }
      : path.endsWith('/preferences') ? { emailNotifications: true }
      : path.endsWith('/institutions') || path.endsWith('/connections') || path.endsWith('/accounts') || path.endsWith('/transactions') ? []
      : { events: [] };
    return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
  });

  await page.goto('/', { waitUntil: 'domcontentloaded' });
  await expect(page.getByRole('button', { name: 'Sign in →' })).toBeVisible();
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in →' }).click();
  await expect(page.getByText('Your workspace is ready.')).toBeVisible();
  const id = workspaces.get(account.localId);
  expect(id).toBeTruthy();
  await page.getByRole('button', { name: /Accounts/ }).click();
  await expect(page.getByRole('heading', { name: 'Accounts', exact: true }).first()).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Accounts', exact: true }).first()).toBeVisible();
  expect(workspaces.get(account.localId)).toBe(id);
  expire = true;
  await page.reload();
  await expect(page.getByRole('button', { name: 'Sign in →' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Accounts', exact: true })).toHaveCount(0);
});
