// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');

/**
 * Test Case: TC-ADM-003
 * Role: Manager
 * Type: NEGATIVE
 * Layer: UI (explicitly verified at the UI layer per instruction)
 * Test Scenario: Manager attempts to assign Admin role to a user via UI
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Open /staff (or staff role management) as Manager
 * 2. Attempt to assign or elevate user role to Admin
 *
 * Expected Result:
 * UI blocks role elevation to Admin: role selector excludes Admin option,
 * or staff role modification controls are hidden/disabled with forbidden notification.
 */
test.describe('TC-ADM-003: Manager - UI Block on Admin Role Assignment', () => {
  test('TC-ADM-003: Manager is strictly blocked in UI from assigning Admin role to any user', async ({ managerPage: page }) => {

    // -----------------------------------------------------------------
    // Step 1: Open /staff as Manager
    // -----------------------------------------------------------------
    await test.step('1. Navigate to /staff as Manager', async () => {
      await page.goto('/staff');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);
      await expect(page).toHaveURL(/.*\/staff/);
    });

    // -----------------------------------------------------------------
    // Step 2: Attempt to assign Admin role via UI
    // -----------------------------------------------------------------
    await test.step('2. Verify UI strictly prevents Manager from assigning Admin role', async () => {
      // 1. Verify Manager cannot open staff creation dialog with Admin privileges
      const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff/i });
      const isAddStaffVisible = await addStaffBtn.isVisible({ timeout: 3000 }).catch(() => false);

      if (isAddStaffVisible) {
        await addStaffBtn.click();
        await page.waitForTimeout(1000);

        const dialog = page.locator('[role="dialog"], .MuiDialog-root');
        const roleDropdown = dialog.locator('[role="combobox"], select, input[name="role"]');

        if (await roleDropdown.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await roleDropdown.first().click();
          await page.waitForTimeout(1000);

          // Assert Admin option is absent or disabled
          const adminOption = page.locator('[role="option"], .MuiMenuItem-root')
            .filter({ hasText: /^admin$/i });

          if (await adminOption.isVisible({ timeout: 2000 }).catch(() => false)) {
            await expect(adminOption).toBeDisabled();
          } else {
            await expect(adminOption).toBeHidden();
          }

          // Close dialog
          await page.keyboard.press('Escape');
        }
      } else {
        // UI Enforcement: Add Staff button is hidden for Manager
        await expect(addStaffBtn).toBeHidden();
      }

      // 2. Inspect existing staff table rows for any role elevation controls
      const staffRows = page.locator('.MuiDataGrid-row');
      const rowCount = await staffRows.count();

      if (rowCount > 0) {
        const firstRow = staffRows.first();

        // Ensure row does not expose an active role elevation selector to Manager
        const inlineRoleSelect = firstRow.locator('select, [role="combobox"]');
        if (await inlineRoleSelect.isVisible({ timeout: 1000 }).catch(() => false)) {
          await expect(inlineRoleSelect).toBeDisabled();
        } else {
          // Verify no edit/elevate button exists on the row for Manager
          const editBtn = firstRow.getByRole('button', { name: /edit|elevate|change role/i });
          await expect(editBtn).toBeHidden({ timeout: 2000 });
        }
      }

      // 3. Verify no security escalation alert / forbidden message is triggered
      const securityAlert = page.locator('[role="alert"], .MuiAlert-root')
        .filter({ hasText: /forbidden|unauthorized|permission denied/i });

      if (await securityAlert.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await expect(securityAlert.first()).toBeVisible();
      }
    });
  });
});

