import { expect, test } from '@playwright/test';

test.describe('Step 09 Muscle Anatomy Map & Mobile Layout', () => {
  test('renders interactive front/back muscle map, updates depth proxy on replay, and stacks cleanly on mobile', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/session');

    await expect(
      page.getByRole('img', { name: /Human muscle anatomy map \(front view\)/i })
    ).toBeVisible();
    await expect(page.getByText(/Not EMG · Visual Only/i)).toBeVisible();

    // Run synthetic fixture replay -> Estimated Position / Depth Proxy becomes available
    await page.getByRole('button', { name: /Run Synthetic Replay/i }).click();
    await expect(page.getByText(/% target proximity/i)).toBeVisible();

    // Toggle Front / Back views cleanly
    await page.getByRole('button', { name: /Back View/i }).click();
    await expect(
      page.getByRole('img', { name: /Human muscle anatomy map \(back view\)/i })
    ).toBeVisible();

    // Verify mobile viewport keeps safety stop & player accessible alongside Muscle Anatomy tab
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Muscle Anatomy Map', exact: true }).click();
    await expect(page.getByRole('img', { name: /Human muscle anatomy map/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Start Guided Session/i })).toBeVisible();
  });
});
