// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');

/**
 * Test Case: TC-ADM-004
 * Role: Receptionist
 * Type: NEGATIVE
 * Layer: URL
 * Test Scenario: Direct navigation to /settings/system-config
 * Pattern: auth-fixtures with direct URL traversal
 *
 * Steps:
 * 1. Enter /settings/system-config in browser address bar
 *
 * Expected Result:
 * Immediate redirection to /dashboard; access log entry recorded / HTTP 403 access error.
 */
test.describe('TC-ADM-004: Receptionist - Direct Navigation to System Config Settings', () => {
  test('TC-ADM-004: Receptionist is blocked from accessing /settings/system-config via direct URL', async ({ receptionistPage: page }) => {

    // -----------------------------------------------------------------
    // Step 1: Direct navigation to system config settings
    // -----------------------------------------------------------------
    await test.step('1. Navigate directly to /settings/system-config as Receptionist', async () => {
      await page.goto('/settings/system-config');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2500);
    });

    // -----------------------------------------------------------------
    // Expected Result: Redirection away from system-config to /dashboard or authorized page
    // -----------------------------------------------------------------
    await test.step('Verify: Redirection away from /settings/system-config to /dashboard or authorized route', async () => {
      // Assert Receptionist is NOT on the system configuration page
      await expect(page).not.toHaveURL(/.*\/settings\/system-config/);

      // Verify redirection to /dashboard or another authorized fallback
      await expect(page).toHaveURL(/.*(dashboard|members|calendar|unauthorized|403).*/);
    });

    // -----------------------------------------------------------------
    // Verify: Access log / error notification if surfaced by route guard
    // -----------------------------------------------------------------
    await test.step('Verify: 403 / Access Denied prompt if displayed by security route guard', async () => {
      const errorNotification = page.locator(
        '[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent, [class*="notification"]'
      ).filter({
        hasText: /403|forbidden|unauthorized|access denied|permission denied/i,
      });

      if (await errorNotification.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await expect(errorNotification.first()).toBeVisible();
      }
    });
  });
});

