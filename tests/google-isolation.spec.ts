import { expect, test, type Page } from '@playwright/test';
import { loadEnv } from 'vite';

test.setTimeout(120_000);
test.beforeEach(async ({ request, context }) => {
  await context.route(/^https:\/\//, route => route.abort());
  const project = loadEnv('development', process.cwd(), 'VITE_').VITE_FIREBASE_PROJECT_ID;
  await expect.poll(async () => {
    try { return (await request.get('http://127.0.0.1:9099/emulator/v1/projects/' + project + '/config')).ok(); }
    catch { return false; }
  }, { timeout: 60_000 }).toBe(true);
});
// Only Playwright intercepts workspace calls. Spring authorization is exercised by Maven.
async function fixture(page: Page) {
  const owners = new Map<string, string>();
  await page.route('http://localhost:18081/api/v1/**', async route => {
    const token = route.request().headers().authorization?.split(' ')[1];
    if (!token) return route.fulfill({ status: 401 });
    const claims = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString());
    expect(claims.firebase.sign_in_provider).toBe('google.com');
    const uid = claims.sub;
    expect(uid).toBeTruthy();
    if (!owners.has(uid)) owners.set(uid, 'Local owner ' + (owners.size + 1));
    const name = owners.get(uid);
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/workspace') ? { workspaceId: uid, mode: 'simulation', createdAt: '2026-01-01' }
      : path.endsWith('/profile') ? { displayName: name }
      : path.endsWith('/preferences') ? { emailNotifications: true }
      : path.includes('/demo/') ? []
      : path.endsWith('/finance/transactions') ? { items: [], total: 0, page: 0, size: 20 }
      : path.endsWith('/finance/summary') ? { from: '2026-01-01', to: '2026-01-31', currency: 'INR', totalBalance: 0, income: 0, expenses: 0, netCashFlow: 0, pendingTotal: 0, previousIncome: 0, previousExpenses: 0, spendingByCategory: [], monthlyTotals: [], accountTotals: [] }
      : path.endsWith('/finance/insights') ? { topMerchants: [], largestExpenses: [], recommendations: [] }
      : ['/finance/categories', '/finance/budgets', '/finance/goals', '/finance/recurring'].some(end => path.endsWith(end)) ? []
      : { events: [] };
    await route.fulfill({ json });
  });
  return owners;
}

async function google(page: Page, email = crypto.randomUUID() + '@example.test') {
  await page.evaluate(value => sessionStorage.setItem('mock-google-email', value), email);
  await page.getByRole('button', { name: /Google/ }).click();
  return email;
}

// Replace just the provider interaction in this browser's Vite module response.
// The SDK still exchanges the mock provider identity with the local Auth Emulator.
test.beforeEach(async ({ page }) => {
  await page.route('**/src/main-polished.tsx*', async route => {
    const response = await route.fetch();
    const source = await response.text();
    const patched = source.replace(/signInWithPopup\(auth, provider\)/g,
      "import('/node_modules/.vite/deps/firebase_auth.js').then(({ signInWithCredential, GoogleAuthProvider }) => { const email = sessionStorage.getItem('mock-google-email'); if (auth.emulatorConfig?.port !== 9099) throw new Error('Local emulator required'); return signInWithCredential(auth, GoogleAuthProvider.credential(JSON.stringify({sub:email,email,email_verified:true}))); })");
    expect(patched).not.toBe(source);
    await route.fulfill({ response, body: patched });
  });
});
test('mocked Google sign-in with an emulator provider credential', async ({ page }) => {
  await fixture(page);
  await page.goto('/');
  await google(page);
  await expect(page.getByRole('heading', { name: 'Welcome, Local owner 1' })).toBeVisible();
});

test('two emulator users see only their own workspace across account switch and refresh', async ({ page }) => {
  const owners = await fixture(page);
  await page.goto('/');
  const firstEmail = await google(page);
  await expect(page.getByRole('heading', { name: 'Welcome, Local owner 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await google(page);
  await expect(page.getByRole('heading', { name: 'Welcome, Local owner 2' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Welcome, Local owner 2' })).toBeVisible();
  await expect(page.getByText(/Local owner 1/)).toHaveCount(0);
  expect(owners.size).toBe(2);
  await page.getByRole('button', { name: 'Sign out' }).click();
  await google(page, firstEmail);
  await expect(page.getByRole('heading', { name: 'Welcome, Local owner 1' })).toBeVisible();
  await expect(page.getByText(/Local owner 2/)).toHaveCount(0);
});

test('mock bank consent, sync, account balance, transactions and disconnect', async ({ page }) => {
  await fixture(page);
  let connected = false;
  let synced = 0;
  await page.route('http://localhost:18081/api/v1/bank/**', async route => {
    const path = new URL(route.request().url()).pathname;
    const json = path.endsWith('/institutions') ? [{ id: 'mock-horizon', name: 'Horizon Bank (sample)' }]
      : path.endsWith('/sessions') ? { sessionId: 'session-1', status: 'PENDING' }
      : path.endsWith('/complete') ? (connected = true, { connectionId: 'connection-1', status: 'ACTIVE' })
      : path.endsWith('/connections') ? (connected ? [{ id: 'connection-1', institutionId: 'mock-horizon', institutionName: 'Horizon Bank (sample)', status: 'ACTIVE', syncStatus: synced ? 'SUCCESS' : 'NEVER' }] : [])
      : path.endsWith('/accounts') ? (connected ? [{ id: 'account-1', connectionId: 'connection-1', name: 'Everyday savings', type: 'SAVINGS', mask: '4829', balance: 128450.5 }] : [])
      : path.endsWith('/transactions') ? (connected ? [{ id: 'transaction-1', merchant: 'Employer', description: 'Salary', date: '2026-01-15', category: 'INCOME', pending: false, direction: 'CREDIT', amount: 85000 }] : [])
      : path.endsWith('/sync') ? (synced++, { status: 'SUCCESS' }) : {};
    if (route.request().method() === 'DELETE') { connected = false; await route.fulfill({ status: 204 }); return; }
    await route.fulfill({ json });
  });
  await page.goto('/');
  await google(page);
  await expect(page.getByRole('heading', { name: 'Welcome, Local owner 1' })).toBeVisible();
  await page.getByRole('button', { name: 'Accounts' }).click();
  await page.getByRole('button', { name: 'Connect account' }).click();
  await page.getByLabel('Institution').selectOption('mock-horizon');
  await page.getByRole('button', { name: 'Consent and connect' }).click();
  await expect(page.getByText('Everyday savings')).toBeVisible();
  await expect(page.getByText('₹1,28,450.50')).toBeVisible();
  await page.getByRole('button', { name: 'Sync', exact: true }).click();
  await expect(page.getByText('Sync: SUCCESS')).toBeVisible();
  await page.getByRole('button', { name: 'Transactions & payments' }).click();
  await expect(page.getByText('Salary')).toBeVisible();
  await page.getByRole('button', { name: 'Accounts' }).click();
  await page.getByRole('button', { name: 'Disconnect' }).click();
  await expect(page.getByText('Everyday savings')).toHaveCount(0);
});
