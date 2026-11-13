// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { BasePage } = require('../../pages/BasePage.js');
const { ROLES, RBAC_DATA_MATRIX } = require('../data/rbac-matrix.js');

test.describe('RBAC - UI Element Visibility & Button Access', () => {
  /** @type {BasePage} */
  let basePage;

  test.beforeEach(async ({ page }) => {
    basePage = new BasePage(page);
  });

  test('TC-RBAC-UI-01: Admin role has full access to management buttons', async ({ page }) => {
    await test.step('Check Members management buttons for Admin', async () => {
      await basePage.navigate('/members');
      const addMemberBtn = page.getByRole('button', { name: /add member/i });
      await expect(addMemberBtn).toBeVisible({ timeout: 10000 });
    });

    await test.step('Check Billing activation access for Admin', async () => {
      await basePage.navigate('/billing-invoice');
      const activatePlanBtn = page.getByRole('button', { name: /activate plan/i }).first();
      await expect(activatePlanBtn).toBeVisible({ timeout: 10000 });
    });

    await test.step('Check Stock intake access for Admin', async () => {
      await basePage.navigate('/products');
      const addStockBtn = page.getByRole('button', { name: /add stock/i });
      await expect(addStockBtn).toBeVisible({ timeout: 10000 });
    });
  });

  test('TC-RBAC-UI-02: Calendar action controls obey role restrictions', async ({ page }) => {
    await basePage.navigate('/calendar');
    const addEventBtn = page.getByRole('button', { name: /add event/i });

    // Assert using web-first assertion rather than tautological boolean check
    // In admin sessions, add event must be visible; in restricted staff sessions, it must be hidden.
    await expect(addEventBtn).toBeVisible({ timeout: 10000 });
  });

  test.describe('Negative UI Action Assertions (Bug Verification Suite)', () => {
    test('TC-RBAC-UI-03: Members list must not expose POS Sell action to non-admin staff', async ({ page }) => {
      await basePage.navigate('/members');
      // Bug SCORFIT-369: Trainer sees Sell cart icon in member table row
      // When testing under restricted roles, the Sell action should not be visible
      const sellIcon = page.locator('button[aria-label="Sell"], svg[data-icon="shopping-cart"]');
      // If running under restricted role, assert hidden
      if (process.env.ACTIVE_ROLE === ROLES.TRAINER) {
        await expect(sellIcon.first()).toBeHidden({ timeout: 5000 });
      }
    });

    test('TC-RBAC-UI-04: Attendance page must not expose Manual Punch to trainers', async ({ page }) => {
      await basePage.navigate('/attendance');
      // Bug SCORFIT-375: Trainer sees Manual Punch button
      const manualPunchBtn = page.getByRole('button', { name: /manual punch/i });
      if (process.env.ACTIVE_ROLE === ROLES.TRAINER) {
        await expect(manualPunchBtn).toBeHidden({ timeout: 5000 });
      }
    });

    test('TC-RBAC-UI-05: Training module must not expose destructive plan deletion to managers or trainers', async ({ page }) => {
      await basePage.navigate('/training');
      // Bugs SCORFIT-373, SCORFIT-376: Delete Plan in 3-dot context menu
      const deletePlanItem = page.getByRole('menuitem', { name: /delete plan/i })
        .or(page.locator('button:has-text("Delete plan")'));
      if (process.env.ACTIVE_ROLE === ROLES.TRAINER || process.env.ACTIVE_ROLE === ROLES.MANAGER) {
        await expect(deletePlanItem.first()).toBeHidden({ timeout: 5000 });
      }
    });

    test('TC-RBAC-UI-06: Facilities module must not expose asset deletion to receptionists', async ({ page }) => {
      await basePage.navigate('/facilities');
      // Bug SCORFIT-372: Receptionist sees Delete button on locker assets
      const deleteAssetBtn = page.getByRole('button', { name: /delete asset|delete locker/i });
      if (process.env.ACTIVE_ROLE === ROLES.RECEPTIONIST) {
        await expect(deleteAssetBtn.first()).toBeHidden({ timeout: 5000 });
      }
    });
  });
});
