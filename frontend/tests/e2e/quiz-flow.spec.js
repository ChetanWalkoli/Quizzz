const { test, expect } = require('@playwright/test');

test.describe('Quizzz E2E Core Flows', () => {
  test('registers a new user and navigates to dashboard', async ({ page }) => {
    await page.goto('/register');

    await page.getByPlaceholder('h4ck3r').fill('e2e_student');
    await page.getByPlaceholder('user@quizzz.io').fill('e2e_student@quizzz.io');
    const passwords = page.getByPlaceholder('••••••••');
    await passwords.nth(0).fill('Password123!');
    await passwords.nth(1).fill('Password123!');

    await page.getByRole('button', { name: /register/i }).click();
    await page.waitForURL('**/dashboard', { timeout: 15000 });
    await expect(page).toHaveURL(/\/dashboard/);
  });

  test('generates a quiz in isolated demo mode and starts an attempt', async ({ page }) => {
    await page.goto('/quiz/generate');

    await page.getByPlaceholder(/javascript, space history/i).fill('JavaScript');
    await page.getByRole('button', { name: /generate neural quiz/i }).click();

    const launchBtn = page.getByRole('button', { name: /initialize mission/i });
    await expect(launchBtn).toBeVisible({ timeout: 15000 });
    await launchBtn.click();

    await page.waitForURL(/\/quiz\/[a-zA-Z0-9_-]+/, { timeout: 15000 });
    const startBtn = page.getByRole('button', { name: /start|begin|initialize/i }).first();
    if (await startBtn.isVisible()) {
      await startBtn.click();
    }

    await expect(page.getByText(/QUESTION ACTIVE/i)).toBeVisible({ timeout: 10000 });
  });
});
