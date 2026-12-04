import { expect, test } from '@playwright/test';
import { loadEnv } from 'vite';

const email = () => `aurum-${Date.now()}-${Math.random().toString(36).slice(2)}@example.test`;
const password = 'LocalTestPass123!';

test('registration, verification state, reset, login and logout through Auth Emulator', async ({ page, request }) => {
  test.setTimeout(180_000);
  const projectId = loadEnv('development', process.cwd(), 'VITE_').VITE_FIREBASE_PROJECT_ID;
  await expect.poll(async () => {
    try { return (await request.get(`http://127.0.0.1:9099/emulator/v1/projects/${projectId}/config`)).status(); }
    catch { return 0; }
  }, { timeout: 60_000 }).not.toBe(0);
  page.on('console', message => { if (message.type() === 'error' && message.text().includes('Verification resend failed')) console.error(message.text()); });
  page.on('response', async response => {
    if (!response.url().includes('sendOobCode')) return;
    const body = await response.json().catch(() => ({}));
    console.log('Verification endpoint', response.status(), body?.error?.message || 'ok');
  });
  const account = email();
  await page.goto('/');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Email address').fill(account);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Create account' }).click();
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
  await page.waitForTimeout(65_000);
  await page.getByRole('button', { name: 'Resend email' }).click();
  await expect(page.getByText('Verification email sent.')).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByLabel('Email address').fill(account);
  await page.getByRole('button', { name: 'Forgot password?' }).click();
  await expect(page.getByText('Password reset email sent.')).toBeVisible();
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Sign in →' }).click();
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Verify your email' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
});
