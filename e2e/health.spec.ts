import { expect, test } from '@playwright/test';

test('loads Yoga Therapy Coach shell and connects to live /api/health', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
  });

  await page.goto('/');

  await expect(page.getByRole('heading', { name: /BREATHE DEEPLY/i })).toBeVisible();
  await expect(page.getByText('ai-yoga-therapy-api').first()).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('ok', { exact: true }).first()).toBeVisible();
});
