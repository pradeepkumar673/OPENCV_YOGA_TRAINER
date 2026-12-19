import { expect, test } from '@playwright/test';

test.describe('Step 10 Post-Session Check-In & History Route', () => {
  test('opens Post-Session Pain & Recovery Check-In dialog after ending a guided session on /session', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/session');
    await page.getByRole('button', { name: /Start Guided Session/i }).click();
    await page.getByRole('button', { name: /^End Session$/i }).click();

    const endConfirmDialog = page.getByRole('dialog');
    await expect(endConfirmDialog).toBeVisible();
    await endConfirmDialog.getByRole('button', { name: /Confirm End Session/i }).click();

    const checkInDialog = page.getByRole('dialog');
    await expect(
      checkInDialog.getByRole('heading', { name: /Post-Session Pain & Recovery Check-In/i })
    ).toBeVisible();
    await expect(checkInDialog.getByLabel(/Post-Session Pain Rating/i)).toBeVisible();

    await checkInDialog.getByLabel(/Post-Session Pain Rating/i).selectOption('3');
    await checkInDialog.getByRole('button', { name: /Confirm & Save Check-In/i }).click();

    await expect(page.getByText(/Post-Session Check-In Summary/i)).toBeVisible();
  });

  test('redirects unauthenticated visit to /history cleanly to /sign-in', async ({ page }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/history');
    await expect(page).toHaveURL(/\/sign-in$/);
    await expect(page.getByRole('heading', { name: /Welcome to SanaMotion AI/i })).toBeVisible();
  });
});
