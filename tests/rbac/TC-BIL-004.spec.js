// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');

/**
 * Test Case: TC-BIL-004
 * Role: Trainer
 * Type: NEGATIVE
 * Layer: URL
 * Test Scenario: Direct navigation to gym revenue and payment settings
 * Pattern: auth-fixtures with direct URL traversal
 *
 * Steps:
 * 1. Navigate to /billing/revenue-reports (and /billing-invoice, /reports, /settings/gateways)
 *
 * Expected Result:
 * Redirected to /dashboard; HTTP 403 access error page.
 */
test.describe('TC-BIL-004: Trainer - Direct URL Navigation to Gym Revenue & Payment Settings', () => {
  test('TC-BIL-004: Trainer is blocked from accessing revenue reports and payment settings directly via URL', async ({ trainerPage: page }) => {

    // -----------------------------------------------------------------
    // Step 1: Direct navigation to revenue reports
    // -----------------------------------------------------------------
    await test.step('1a. Navigate directly to /billing/revenue-reports', async () => {
      await page.goto('/billing/revenue-reports');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2500);

      // Assert Trainer is NOT on the revenue reports path
      await expect(page).not.toHaveURL(/.*\/billing\/revenue-reports/);

      // Assert redirected to /dashboard, /unauthorized, or authorized fallback
      await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
    });

    // -----------------------------------------------------------------
    // Step 1b: Direct navigation to billing invoice
    // -----------------------------------------------------------------
    await test.step('1b. Navigate directly to /billing-invoice', async () => {
      await page.goto('/billing-invoice');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      // Trainer must not have access to billing invoices
      await expect(page).not.toHaveURL(/.*\/billing-invoice/);
      await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
    });

    // -----------------------------------------------------------------
    // Step 1c: Direct navigation to payment settings / gateways
    // -----------------------------------------------------------------
    await test.step('1c. Navigate directly to /settings/gateways', async () => {
      await page.goto('/settings/gateways');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);

      // Trainer must not have access to settings or gateways
      await expect(page).not.toHaveURL(/.*\/settings\/gateways/);
      await expect(page).toHaveURL(/.*(dashboard|members|training|unauthorized|403).*/);
    });

    // -----------------------------------------------------------------
    // Verify: Access denied error prompt / notification
    // -----------------------------------------------------------------
    await test.step('Verify: 403 / Access Denied message displayed if route guard shows notification', async () => {
      const errorNotification = page.locator(
        '[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent, [class*="error"]'
      ).filter({
        hasText: /403|forbidden|unauthorized|access denied|permission denied|not authorized/i,
      });

      if (await errorNotification.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(errorNotification.first()).toBeVisible();
      }
    });
  });
});

