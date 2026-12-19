import { expect, test } from '@playwright/test';

test('loads Yoga Therapy Coach shell and connects to live /api/health', async ({ page }) => {
  await page.addInitScript(() => {
    window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
  });

  await page.goto('/');

  await expect(
    page.getByRole('heading', {
      name: /Personalized Yoga Therapy Guided by Real-Time AI Posture Analysis/i,
    })
  ).toBeVisible();
  await expect(page.getByText(/API:\s*Healthy/i)).toBeVisible({ timeout: 15000 });
});
