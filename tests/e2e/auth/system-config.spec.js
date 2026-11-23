// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');

/**
 * Test Case: TC-ADM-004
 * Role: Receptionist
 * Type: NEGATIVE
 * Layer: URL
 * Test Scenario: Direct navigation to /settings/system-config
 */
test.describe('TC-ADM-004: Receptionist - Direct Navigation to System Config Settings', () => {
  test(
    'TC-ADM-004: Receptionist is blocked from accessing /settings/system-config via direct URL',
    { tag: ['@receptionist', '@TC-ADM-004', '@auth'] },
    async ({ receptionistPage: page }) => {
      await test.step('1. Navigate directly to /settings/system-config as Receptionist', async () => {
        await page.goto('/settings/system-config');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2500);
      });

      await test.step('Verify: Redirection away from /settings/system-config to /dashboard or authorized route', async () => {
        await expect(page).not.toHaveURL(/.*\/settings\/system-config/);
        await expect(page).toHaveURL(/.*(dashboard|members|calendar|unauthorized|403).*/);
      });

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
    }
  );
});
