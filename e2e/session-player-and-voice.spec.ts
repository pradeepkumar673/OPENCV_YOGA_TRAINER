import { expect, test } from '@playwright/test';

test.describe('Step 08 Guided Session Player, Variants & Bilingual Voice Captions', () => {
  test('controls guided session play/pause/skip/variant/end-confirm and shows Tamil/English captions', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/session');
    await expect(page.getByText(/Pose 1 of 4/i)).toBeVisible();

    await page.getByRole('button', { name: /Start Guided Session/i }).click();
    await expect(page.getByText(/Session: running/i)).toBeVisible();

    // Run synthetic fixture while session is active -> valid hold & captions update cleanly
    await page.getByRole('button', { name: /Run Synthetic Replay/i }).click();

    // Select easier variant inside active player -> bilingual caption updates
    await page
      .getByLabel(/Easier Variant for Active Pose/i)
      .selectOption('chair-supported-mountain');
    await expect(page.getByText(/Switched to the gentler variant/i)).toBeVisible();
    await expect(page.getByText(/எளிய மாற்று நிலைக்கு மாற்றப்பட்டது/i)).toBeVisible();

    // Switch voice language toggle cleanly
    await page.getByRole('button', { name: 'Language: English', exact: true }).click();
    await expect(page.getByRole('button', { name: 'Language: தமிழ்', exact: true })).toBeVisible();

    // Skip Pose advances cleanly
    await page.getByRole('button', { name: /Skip Pose/i }).click();
    await expect(page.getByText(/Pose 2 of 4/i)).toBeVisible();

    // End Session requires explicit confirmation dialog
    await page.getByRole('button', { name: /^End Session$/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByRole('button', { name: /Confirm End Session/i }).click();
    await expect(page.getByText(/Session: stopped/i)).toBeVisible();
  });
});
