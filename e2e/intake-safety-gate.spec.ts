import { expect, test } from '@playwright/test';

test.describe('Step 04 Protected Routes & Auth Entry', () => {
  test('redirects unauthenticated visit to /assessment to /sign-in and validates email', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/assessment');
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { name: /Welcome to SanaMotion AI/i })).toBeVisible();

    await page.getByLabel(/Email Address/i).fill('bad-email');
    await page.getByRole('button', { name: /^Sign In$/i }).click();
    await expect(page.getByText(/Enter a valid email address/i)).toBeVisible();
  });
});
