import { expect, test } from '@playwright/test';

test.describe('Step 05 Pose Library & Session Planner', () => {
  test('browses starter poses, filters by category/search, inspects variants modal, and guards /plan', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/poses');
    await expect(page.getByRole('heading', { name: /Yoga Therapy Pose Library/i })).toBeVisible();
    await expect(
      page.getByText(/Non-Diagnostic Demo Pose Metadata|Viewing Demo Seed Preview/i)
    ).toBeVisible();
    await expect(page.getByText(/Seated Neck & Shoulder Release/i)).toBeVisible();

    await page.getByLabel(/Search poses/i).fill('Bridge');
    await expect(page.getByText(/Low Supported Bridge/i)).toBeVisible();

    await page
      .getByRole('button', { name: /Inspect Form/i })
      .first()
      .click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText(/Supine Gentle Pelvic Tilt/i)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();

    // Protected /plan route redirects unauthenticated visitor cleanly to /sign-in
    await page.goto('/plan');
    await expect(page).toHaveURL(/\/sign-in$/);
  });
});
