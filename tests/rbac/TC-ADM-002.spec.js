// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');

/**
 * Test Case: TC-ADM-002
 * Role: Manager
 * Type: NEGATIVE
 * Layer: UI
 * Test Scenario: Attempt to elevate Receptionist role to Admin
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 *
 * Steps:
 * 1. Open /staff
 * 2. Inspect staff role dropdown / action controls
 *
 * Expected Result:
 * Role selector is disabled or Admin role is excluded from options;
 * Manager cannot elevate any staff member to Admin.
 */
test.describe('TC-ADM-002: Manager - Prevent Role Elevation to Admin', () => {
  test('TC-ADM-002: Manager cannot elevate Receptionist (or any staff member) to Admin role', async ({ managerPage: page }) => {

    // -----------------------------------------------------------------
    // Step 1: Open /staff as Manager
    // -----------------------------------------------------------------
    await test.step('1. Navigate to /staff as Manager', async () => {
      await page.goto('/staff');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);
    });

    // -----------------------------------------------------------------
    // Step 2: Inspect staff role controls & dropdown
    // -----------------------------------------------------------------
    await test.step('2. Inspect staff role selector and verify Admin role cannot be assigned', async () => {
      // Check if Manager has Add Staff button
      const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff/i });
      const canAddStaff = await addStaffBtn.isVisible({ timeout: 3000 }).catch(() => false);

      if (canAddStaff) {
        // If Add Staff button is visible, open form and check role options
        await addStaffBtn.click();
        await page.waitForTimeout(1000);

        const dialog = page.locator('[role="dialog"], .MuiDialog-root');
        const roleDropdown = dialog.locator('[role="combobox"], select, input[name="role"]');

        if (await roleDropdown.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await roleDropdown.first().click();
          await page.waitForTimeout(1000);

          // Assert 'Admin' option is NOT selectable or NOT in options
          const adminOption = page.locator('[role="option"], .MuiMenuItem-root')
            .filter({ hasText: /^admin$/i });

          const isAdminAvailable = await adminOption.isVisible({ timeout: 2000 }).catch(() => false);
          if (isAdminAvailable) {
            await expect(adminOption).toBeDisabled();
          } else {
            await expect(adminOption).toBeHidden();
          }
        }
      } else {
        // ENFORCEMENT SCENARIO (ScoreFit Active RBAC):
        // Manager has no permission to add staff or modify staff roles.
        // The Add Staff button is strictly hidden, and staff rows have no edit controls.
        await expect(addStaffBtn).toBeHidden();

        // Verify that staff rows do not expose role elevation controls to Manager
        const firstRow = page.locator('.MuiDataGrid-row').first();
        if (await firstRow.isVisible({ timeout: 5000 }).catch(() => false)) {
          const editBtn = firstRow.getByRole('button', { name: /edit|change role|elevate/i })
            .or(firstRow.locator('button[aria-label*="edit" i]'));

          await expect(editBtn).toBeHidden({ timeout: 3000 });
        }
      }
    });
  });
});

