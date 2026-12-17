import { expect, test } from '@playwright/test';

test('loads Yoga Therapy Coach shell and connects to live /api/health', async ({ page }) => {
  await page.goto('/');

  await expect(
    page.getByRole('heading', { name: /Condition-Aware Yoga & Posture Sanctuary/i })
  ).toBeVisible();

  await expect(page.getByText('ai-yoga-therapy-api')).toBeVisible({ timeout: 15000 });
  await expect(page.getByText('ok', { exact: true })).toBeVisible();
});
