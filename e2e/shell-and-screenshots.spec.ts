import { expect, test } from '@playwright/test';

const SCREENSHOT_DIR = 'test-results/step03-screenshots';

test.describe('Step 03 Sanctuary UI, Intro, Navigation & Responsive Captures', () => {
  test('plays/skips intro, verifies all routes, and captures desktop/tablet/mobile screenshots', async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/?intro=1');

    const intro = page.getByTestId('sanctuary-intro');
    await expect(intro).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/01-intro-desktop.png` });

    await page.getByRole('button', { name: /Skip Sanctuary intro/i }).click();
    await expect(intro).toBeHidden();

    await expect(page.getByRole('heading', { name: /BREATHE DEEPLY/i })).toBeVisible();
    await expect(page.getByText('ai-yoga-therapy-api').first()).toBeVisible({ timeout: 15000 });
    await page.screenshot({ path: `${SCREENSHOT_DIR}/02-landing-desktop.png`, fullPage: true });

    // Navigate through key routes on desktop
    await page.getByRole('link', { name: 'Pose Library', exact: true }).first().click();
    await expect(page.getByRole('heading', { name: /Yoga Therapy Pose Library/i })).toBeVisible();

    await page.getByRole('link', { name: 'Codex', exact: true }).first().click();
    await expect(
      page.getByRole('heading', { name: /Design Tokens & Accessible UI Components/i })
    ).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/03-codex-desktop.png` });

    // Tablet viewport
    await page.setViewportSize({ width: 768, height: 1024 });
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /BREATHE DEEPLY/i })).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/04-landing-tablet.png` });

    // Mobile viewport + drawer test
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    const menuBtn = page.getByRole('button', { name: /Open navigation menu/i });
    await expect(menuBtn).toBeVisible();
    await menuBtn.click();
    await expect(page.locator('#mobile-nav-drawer')).toBeVisible();
    await page.screenshot({ path: `${SCREENSHOT_DIR}/05-mobile-drawer.png` });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(overflow).toBe(false);
  });
});
