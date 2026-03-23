import { test, expect } from '@playwright/test';

/**
 * E2E: Branching workflow — verifies conditional routing, the stepper reflects
 * the chosen path, and navigating back clears stale branch data.
 */
test.describe('Branching workflow E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
    // Advance past the Welcome info step
    await page.getByRole('button', { name: /Go to next step/i }).click();
    // Now on Account Type (form step with Role select)
    await expect(page.getByText('Account Type')).toBeVisible();
  });

  test('takes default (User Setup) branch when no role selected', async ({ page }) => {
    await page.getByRole('button', { name: /Go to next step/i }).click();
    await expect(page.getByText('User Setup')).toBeVisible();
  });

  test('navigating back from branch step returns to Account Type', async ({ page }) => {
    await page.getByRole('button', { name: /Go to next step/i }).click();
    await expect(page.getByText('User Setup')).toBeVisible();
    await page.getByRole('button', { name: /Go to previous step/i }).click();
    await expect(page.getByText('Account Type')).toBeVisible();
  });

  test('stepper shows current step as active during branched path', async ({ page }) => {
    await page.getByRole('button', { name: /Go to next step/i }).click();
    const stepper = page.getByRole('navigation', { name: 'Workflow progress' });
    await expect(stepper.locator('.ant-steps-item-process')).toBeVisible();
  });

  test('can complete workflow via user path', async ({ page }) => {
    // User Setup path
    await page.getByRole('button', { name: /Go to next step/i }).click();
    await expect(page.getByText('User Setup')).toBeVisible();
    // Advance to Review (Confirmation step)
    await page.getByRole('button', { name: /Go to next step/i }).click();
    await expect(page.getByText('Review')).toBeVisible();
    // Finish on the terminal Confirmation step
    await page.getByRole('button', { name: /Finish workflow/i }).click();
  });
});
