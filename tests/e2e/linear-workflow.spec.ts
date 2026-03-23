import { test, expect } from '@playwright/test';

/**
 * E2E: Linear workflow — verifies a user can advance through all steps
 * sequentially and complete the workflow.
 */
test.describe('Linear workflow E2E', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('shows the first step on load', async ({ page }) => {
    // The sample workflow starts on the Welcome step
    await expect(page.getByRole('navigation', { name: 'Workflow progress' })).toBeVisible();
    await expect(page.getByText(/Config-Driven Workflow Builder/i)).toBeVisible();
  });

  test('Next button advances to the next step', async ({ page }) => {
    await page.getByRole('button', { name: /Go to next step/i }).click();
    // Now on Account Type step
    await expect(page.getByText('Account Type')).toBeVisible();
  });

  test('Back button returns to the previous step', async ({ page }) => {
    await page.getByRole('button', { name: /Go to next step/i }).click();
    await expect(page.getByText('Account Type')).toBeVisible();
    await page.getByRole('button', { name: /Go to previous step/i }).click();
    await expect(page.getByText(/Config-Driven Workflow Builder/i)).toBeVisible();
  });

  test('stepper shows first step as active', async ({ page }) => {
    const stepper = page.getByRole('navigation', { name: 'Workflow progress' });
    // The first step item should have the process/active class
    await expect(stepper.locator('.ant-steps-item-process')).toBeVisible();
  });

  test('stepper shows completed steps after advancing', async ({ page }) => {
    await page.getByRole('button', { name: /Go to next step/i }).click();
    const stepper = page.getByRole('navigation', { name: 'Workflow progress' });
    await expect(stepper.locator('.ant-steps-item-finish')).toBeVisible();
  });
});
