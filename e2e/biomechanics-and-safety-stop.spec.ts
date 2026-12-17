import { expect, test } from '@playwright/test';

test.describe('Step 07 Biomechanics Rules, Calibration & Safety Interruption', () => {
  test('renders green/red rule feedback from fixtures, triggers safety interruption, and switches to variant cleanly', async ({
    page,
  }) => {
    await page.addInitScript(() => {
      window.sessionStorage.setItem('yoga_sanctuary_intro_done', '1');
    });

    await page.goto('/session');

    // Run neutral standing synthetic fixture -> Green alignment
    await page.getByRole('button', { name: /Run Synthetic Replay/i }).click();
    await expect(page.getByText(/Form: Aligned \(Green\)/i)).toBeVisible();
    await expect(page.getByText(/Hold & Visibility Coverage/i)).toBeVisible();

    // Switch to out-of-range-tilt sequence -> Red outside pose target
    await page.getByLabel(/Synthetic Test Sequence/i).selectOption('out-of-range-tilt');
    await expect(page.getByText(/Form: Outside Target \(Red\)/i)).toBeVisible();

    // Trigger explicit Pain / Dizziness Stop -> non-auto-resuming interruption + variant offer
    await page.getByRole('button', { name: /Pain \/ Dizziness Stop/i }).click();
    await expect(page.getByText(/Safety Interruption — Practice Paused/i)).toBeVisible();

    await page.getByRole('button', { name: /Switch to Variant: Seated Tall Mountain/i }).click();
    await expect(page.getByText(/Safety Interruption — Practice Paused/i)).toBeHidden();
    await expect(
      page.getByText(/Seated Tall Mountain \(Chair Variant\) · Demo Rules/i)
    ).toBeVisible();
  });
});
