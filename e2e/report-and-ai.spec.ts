import { expect, test } from '@playwright/test';

test.describe('Step 12 Wellness Report & Bilingual Protection', () => {
  test('enforces authentication on /report and exposes static bilingual landing copy', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/report');
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { name: /Welcome to SanaMotion AI/i })).toBeVisible();
  });
});
