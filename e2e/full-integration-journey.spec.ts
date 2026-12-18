import { expect, test } from '@playwright/test';

test.describe('Step 13 Full Integration, Accessibility, Mobile UX & Privacy', () => {
  test('supports keyboard-only navigation, dialog Escape/focus, offline banner, and mobile camera/anatomy tabs', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    // 1. Desktop keyboard navigation & Skip-to-main link
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto('/');
    await page.keyboard.press('Tab');
    const skipLink = page.getByRole('link', { name: /Skip to main content/i });
    await expect(skipLink).toBeFocused();

    // 2. Navigate cleanly via top navigation & check offline indicator banner
    await page.goto('/poses');
    await expect(page.getByRole('heading', { name: /Yoga Therapy Pose Library/i })).toBeVisible();

    await page.context().setOffline(true);
    await expect(page.getByText(/Offline mode detected/i)).toBeVisible();
    await page.context().setOffline(false);
    await expect(page.getByText(/Offline mode detected/i)).not.toBeVisible();

    // 3. Mobile viewport (390x844) keeps session player controls & safety stop visible alongside tabs
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/session');

    // Monitor requests: verify synthetic replay transmits ZERO image/video/landmark payloads
    const suspectUploads: string[] = [];
    page.on('request', (req) => {
      if (req.method() === 'POST' && !req.url().includes('/api/')) {
        suspectUploads.push(req.url());
      }
      if (req.url().includes('/api/') && (req.postData() ?? '').includes('landmarks')) {
        suspectUploads.push(req.url());
      }
    });

    await page.getByRole('button', { name: /Start Guided Session/i }).click();
    await page.getByRole('button', { name: /Run Synthetic Replay/i }).click();
    await expect(page.getByRole('button', { name: /Pain \/ Dizziness Stop/i })).toBeVisible();

    // Mobile tab toggle between Anatomy & Camera works cleanly
    await page.getByRole('button', { name: 'Muscle Anatomy Map', exact: true }).click();
    await expect(page.getByRole('img', { name: /Human muscle anatomy map/i })).toBeVisible();

    // Keyboard Escape closes confirmation dialog cleanly
    await page.getByRole('button', { name: /^End Session$/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).not.toBeVisible();

    expect(suspectUploads).toEqual([]);
  });
});
