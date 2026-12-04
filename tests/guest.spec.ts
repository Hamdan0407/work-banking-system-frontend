import { expect, test } from '@playwright/test';

test('guest has a clear sign-in path and sample demo remains separate', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Sign in' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Create an account' })).toBeVisible();
  await page.getByRole('button', { name: 'Explore sample experience' }).click();
  await expect(page.getByText(/demo/i).first()).toBeVisible();
});
