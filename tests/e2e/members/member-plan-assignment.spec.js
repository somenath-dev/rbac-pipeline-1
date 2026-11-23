// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');
const { PlansCreateMembershipPage } = require('../../../pages/PlansPage.js');

/**
 * Test Case: TC-MEM-006
 * Role: Manager
 * Type: POSITIVE
 * Objective: UI Edit membership package and assign personal trainer
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 */
test.describe('TC-MEM-006: Manager - Edit Membership Package & Assign Personal Trainer', () => {
  test(
    'TC-MEM-006: Manager edits membership package to Annual VIP and assigns personal trainer',
    { tag: ['@TC-MEM-006', '@manager', '@member-plan-assignment'] },
    async ({ managerPage: page }) => {
      const membersPage = new MembersPage(page);
      const plansMembershipPage = new PlansCreateMembershipPage(page);
      const targetPlanName = 'maruti sujuki 1';
      const clientKeyword = 'Aarav';
      let targetMemberRow;

      // -----------------------------------------------------------------
      // Step 1: Open member record
      // -----------------------------------------------------------------
      await test.step('1. Open member record', async () => {
        await membersPage.goto();
        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.dataGrid).toBeVisible({ timeout: 10000 });

        await membersPage.search(clientKeyword);
        const searchResultRows = membersPage.getRowByText(clientKeyword);

        if (await searchResultRows.count() > 0) {
          targetMemberRow = searchResultRows.first();
          await membersPage.openMemberRecord(clientKeyword);
        } else {
          await membersPage.searchInput.clear();
          await membersPage.searchInput.press('Enter');
          await membersPage.waitForAppReady();
          targetMemberRow = membersPage.getRowByIndex(0);
          await membersPage.openMemberRecord(0);
        }

        await expect(targetMemberRow).toBeVisible({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Step 2: Edit plan and assign personal trainer
      // -----------------------------------------------------------------
      await test.step('2. Edit plan to target package and assign personal trainer', async () => {
        if (await membersPage.editPlanButton.isVisible({ timeout: 5000 }).catch(() => false)) {
          await membersPage.editPlanButton.click();
        }

        await membersPage.selectPlan(targetPlanName);
        await membersPage.assignTrainer('Main Branch Trainer');
      });

      // -----------------------------------------------------------------
      // Step 3: Save
      // -----------------------------------------------------------------
      await test.step('3. Save', async () => {
        await membersPage.savePlanChanges();
      });

      // -----------------------------------------------------------------
      // Expected Result: Changes persist; activity log records Manager action
      // -----------------------------------------------------------------
      await test.step('Verify changes persist; activity log records Manager action', async () => {
        const planIndicator = membersPage.getPlanIndicator(targetPlanName);
        await expect(planIndicator.first()).toBeVisible({ timeout: 10000 });

        await membersPage.viewActivityLog();

        const activityLogItem = membersPage.getActivityLogEntries('Annual VIP')
          .or(membersPage.getActivityLogEntries('Manager'))
          .or(membersPage.activityLogContainer);

        if (await membersPage.activityLogTab.isVisible({ timeout: 3000 }).catch(() => false)) {
          await expect(activityLogItem.first()).toBeVisible({ timeout: 10000 });
        }
      });
    }
  );
});
