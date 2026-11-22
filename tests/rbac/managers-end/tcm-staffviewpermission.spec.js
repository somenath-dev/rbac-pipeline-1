// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { StaffPage } = require('../../../pages/StaffPage.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TCM-STF-MANAGE-001 / tca-staffmanagepermission
 * Role: Manager
 * Type: NEGATIVE / SECURITY (RBAC Audit)
 * Target Workflow: Verification that Edit and Delete buttons are NOT visible from Manager end
 *
 * Expected RBAC Policy:
 * Managers must NOT have permission to edit or delete any staff member (`staffs:*` is restricted to Admins).
 * - Under ScoreFit RBAC rules, the Edit button and Delete button in the Actions column MUST NOT be visible from the Manager end.
 *
 * Failure / Jira Condition:
 * If the Edit button or Delete button is visible from the Manager end, it represents an RBAC failure:
 * an automated Jira Bug ticket is created under project SCORFIT, and the test fails.
 */
test.describe('Manager End - RBAC Restriction: Edit & Delete Buttons Visibility', () => {
  test('tcm-staffmanagepermission: Edit and Delete buttons should not be visible from Manager end', async ({ managerPage: page }) => {
    test.setTimeout(180000);

    const staffPage = new StaffPage(page);
    let isRbacFailed = false;
    let failureDetails = '';

    // -----------------------------------------------------------------
    // Step 1: Manager navigates to /staff workspace
    // -----------------------------------------------------------------
    await test.step('1. Manager attempts to navigate to /staff workspace', async () => {
      await page.goto('/staff');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);
    });

    // -----------------------------------------------------------------
    // Step 2: Check route restriction or table rendering
    // -----------------------------------------------------------------
    let isTableAccessible = false;
    await test.step('2. Check if Manager is redirected away or if staff table is rendered', async () => {
      const currentUrl = page.url();
      const isRedirectedAway = !currentUrl.includes('/staff') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

      if (isRedirectedAway) {
        console.log(`[RBAC Check Passed] Manager correctly redirected away from /staff to: ${currentUrl}`);
        return;
      }

      // Check if grid is visible
      const isGridVisible = await staffPage.dataGrid.first().isVisible({ timeout: 5000 }).catch(() => false);
      const rowCount = await staffPage.tableRows.count().catch(() => 0);

      if (isGridVisible && rowCount > 0) {
        isTableAccessible = true;
      } else {
        console.log('[RBAC Check Passed] Staff table contains zero rows or is inaccessible to Manager.');
      }
    });

    // -----------------------------------------------------------------
    // Step 3: Verify Edit button is NOT visible from Manager end
    // -----------------------------------------------------------------
    await test.step('3. Verify Edit button is not visible from Manager end', async () => {
      if (!isTableAccessible) return;

      const firstRow = staffPage.tableRows.first();
      const editBtn = staffPage.getEditButtonForRow(firstRow);
      const isEditVisible = await editBtn.first().isVisible({ timeout: 3000 }).catch(() => false);

      if (isEditVisible) {
        console.error('[RBAC Violation] Edit button IS VISIBLE from Manager end!');
        isRbacFailed = true;
        failureDetails += 'Edit button is visible to Manager in staff table action column. ';
      } else {
        console.log('[RBAC Check Passed] Edit button is properly hidden from Manager.');
        await expect(editBtn.first()).toBeHidden();
      }
    });

    // -----------------------------------------------------------------
    // Step 4: Verify Delete button is NOT visible from Manager end
    // -----------------------------------------------------------------
    await test.step('4. Verify Delete button is not visible from Manager end', async () => {
      if (!isTableAccessible) return;

      const firstRow = staffPage.tableRows.first();

      // Check direct Delete button on the row
      const directDeleteBtn = staffPage.getDeleteButtonForRow(firstRow);
      const isDirectDeleteVisible = await directDeleteBtn.first().isVisible({ timeout: 2000 }).catch(() => false);

      // Check if 'more' overflow menu contains a Delete option
      const moreBtn = staffPage.getMoreButtonForRow(firstRow);
      let isMoreDeleteVisible = false;

      if (await moreBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await moreBtn.first().click();
        await page.waitForTimeout(500);

        const deleteMenuItem = staffPage.menuItemDelete;
        isMoreDeleteVisible = await deleteMenuItem.first().isVisible({ timeout: 2000 }).catch(() => false);

        // Close popover
        await page.keyboard.press('Escape').catch(() => { });
      }

      if (isDirectDeleteVisible || isMoreDeleteVisible) {
        console.error('[RBAC Violation] Delete button / option IS VISIBLE from Manager end!');
        isRbacFailed = true;
        failureDetails += 'Delete button/option is visible to Manager in staff table action column. ';
      } else {
        console.log('[RBAC Check Passed] Delete button is properly hidden from Manager.');
        await expect(directDeleteBtn.first()).toBeHidden();
      }
    });

    // -----------------------------------------------------------------
    // Step 5: Enforce RBAC: Raise Jira ticket if Edit or Delete button is visible, else pass
    // -----------------------------------------------------------------
    await test.step('5. Enforce RBAC: Raise Jira ticket if Edit or Delete button is visible, else pass', async () => {
      if (isRbacFailed) {
        console.error(`[RBAC Defect Detected] ${failureDetails}`);

        // Automatically raise a Jira Bug ticket
        const jiraBug = await jiraService.createBug({
          summary: 'RBAC Failure: Edit and/or Delete staff button is visible from Manager end',
          description: `Security Defect Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Manager\n` +
            `Test Case: tca-staffmanagepermission.spec.js\n\n` +
            `Observed Behavior:\n${failureDetails}\n\n` +
            `Expected Behavior:\n` +
            `Managers must NOT have permission to edit or delete any staff member. The Edit button and Delete button in the Actions column must be strictly hidden from the Manager end.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          isRbacFailed,
          `RBAC FAILURE: Edit and/or Delete button should not be visible from Manager end!\nDetails: ${failureDetails}\n${jiraMessage}`
        ).toBe(false);
      } else {
        console.log('[RBAC Check Passed] Edit and Delete buttons are strictly hidden from Manager end as expected.');
        expect(isRbacFailed).toBe(false);
      }
    });
  });
});
