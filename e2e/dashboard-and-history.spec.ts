import { expect, test } from '@playwright/test';

test.describe('Step 11 Dashboard & Session Detail Routes', () => {
  test('protects /dashboard and /history/:id behind authentication on desktop & mobile viewports', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    // Desktop viewport redirect guard
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { name: /Account & Session Access/i })).toBeVisible();

    // Mobile viewport redirect guard on nested /history/:id route
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/history/88000000-0000-4000-8000-000000000001');
    await expect(page).toHaveURL(/\/sign-in$/);
  });
});
