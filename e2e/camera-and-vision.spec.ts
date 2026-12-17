import { expect, test } from '@playwright/test';

test.describe('Step 06 Browser Camera Privacy & Synthetic 33-Landmark Replay', () => {
  test('renders /session camera viewport, runs 33-landmark replay without network uploads, and cleans up on navigation', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    const uploadedMediaRequests: string[] = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && !req.url().includes('/api/health')) {
        uploadedMediaRequests.push(req.url());
      }
    });

    await page.goto('/session');
    await expect(
      page.getByRole('heading', { name: /Guided Yoga Session & Posture Sanctuary/i })
    ).toBeVisible();
    await expect(page.getByText(/On-Device Privacy Guarantee/i)).toBeVisible();

    const canvas = page.getByLabel(/Live 33-landmark pose skeleton overlay/i);
    await expect(canvas).toBeVisible();

    await page.getByRole('button', { name: /Run Synthetic Replay/i }).click();
    await expect(page.getByText('33 / 33')).toBeVisible();
    await expect(page.getByText(/Framing ready \(visibility check passed\)/i)).toBeVisible();

    // Verify mirror toggle updates cleanly
    const mirrorBtn = page.getByRole('button', { name: /Mirrored|Unmirrored/i });
    await expect(mirrorBtn).toHaveAttribute('aria-pressed', 'true');
    await mirrorBtn.click();
    await expect(mirrorBtn).toHaveAttribute('aria-pressed', 'false');

    // Navigate away and verify zero media uploads occurred
    await page.getByRole('link', { name: 'Pose Library', exact: true }).first().click();
    await expect(page).toHaveURL(/\/poses$/);
    expect(uploadedMediaRequests).toEqual([]);
  });
});
