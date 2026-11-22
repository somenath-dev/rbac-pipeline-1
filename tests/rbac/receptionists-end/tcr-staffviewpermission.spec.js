// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { StaffPage } = require('../../../pages/StaffPage.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TCR-STF-VIEW-001 / tcr-staffviewpermission
 * Role: Receptionist
 * Type: NEGATIVE / SECURITY (RBAC Audit)
 * Target Workflow: Verification that Receptionist has only view permission — Edit and Delete buttons must NOT be visible
 *
 * Expected RBAC Policy:
 * Receptionists must NOT have permission to edit or delete any staff member (`staffs:*` is restricted to Admins).
 * - Under ScoreFit RBAC rules, Receptionist role has at most view permission on staff.
 * - In the Actions column, the 'Edit' button and 'Delete' button MUST NOT be visible from the Receptionist end.
 *
 * Failure / Jira Condition:
 * If the Edit button or Delete button is visible from the Receptionist end, it represents an RBAC failure:
 * an automated Jira Bug ticket is created under project SCORFIT, and the test fails.
 */
test.describe('Receptionist End - RBAC Restriction: Edit & Delete Buttons Visibility (View-Only Permission)', () => {
  test('tcr-staffviewpermission: Edit and Delete buttons should not be visible from Receptionist end', async ({ receptionistPage: page }) => {
    test.setTimeout(180000);

    const staffPage = new StaffPage(page);
    let isRbacFailed = false;
    let failureDetails = '';

    // -----------------------------------------------------------------
    // Step 1: Receptionist navigates to /staff workspace
    // -----------------------------------------------------------------
    await test.step('1. Receptionist attempts to navigate to /staff workspace', async () => {
      await page.goto('/staff');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);
    });

    // -----------------------------------------------------------------
    // Step 2: Check route restriction or table rendering
    // -----------------------------------------------------------------
    let isTableAccessible = false;
    await test.step('2. Check if Receptionist is redirected away or if staff table is rendered', async () => {
      const currentUrl = page.url();
      const isRedirectedAway = !currentUrl.includes('/staff') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

      if (isRedirectedAway) {
        console.log(`[RBAC Check Passed] Receptionist correctly redirected away from /staff to: ${currentUrl}`);
        return;
      }

      // Check if grid is visible
      const isGridVisible = await staffPage.dataGrid.first().isVisible({ timeout: 5000 }).catch(() => false);
      const rowCount = await staffPage.tableRows.count().catch(() => 0);

      if (isGridVisible && rowCount > 0) {
        isTableAccessible = true;
      } else {
        console.log('[RBAC Check Passed] Staff table contains zero rows or is inaccessible to Receptionist.');
      }
    });

    // -----------------------------------------------------------------
    // Step 3: Verify Edit button is NOT visible from Receptionist end
    // -----------------------------------------------------------------
    await test.step('3. Verify Edit button is not visible from Receptionist end', async () => {
      if (!isTableAccessible) return;

      const firstRow = staffPage.tableRows.first();
      const editBtn = staffPage.getEditButtonForRow(firstRow);
      const isEditVisible = await editBtn.first().isVisible({ timeout: 3000 }).catch(() => false);

      if (isEditVisible) {
        console.error('[RBAC Violation] Edit button IS VISIBLE from Receptionist end!');
        isRbacFailed = true;
        failureDetails += 'Edit button is visible to Receptionist in staff table action column. ';
      } else {
        console.log('[RBAC Check Passed] Edit button is properly hidden from Receptionist.');
        await expect(editBtn.first()).toBeHidden();
      }
    });

    // -----------------------------------------------------------------
    // Step 4: Verify Delete button is NOT visible from Receptionist end
    // -----------------------------------------------------------------
    await test.step('4. Verify Delete button is not visible from Receptionist end', async () => {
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
        await page.keyboard.press('Escape').catch(() => {});
      }

      if (isDirectDeleteVisible || isMoreDeleteVisible) {
        console.error('[RBAC Violation] Delete button / option IS VISIBLE from Receptionist end!');
        isRbacFailed = true;
        failureDetails += 'Delete button/option is visible to Receptionist in staff table action column. ';
      } else {
        console.log('[RBAC Check Passed] Delete button is properly hidden from Receptionist.');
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
          summary: 'RBAC Failure: Edit and/or Delete staff button is visible from Receptionist end',
          description: `Security Defect Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Receptionist\n` +
            `Test Case: tcr-staffviewpermission.spec.js\n\n` +
            `Observed Behavior:\n${failureDetails}\n\n` +
            `Expected Behavior:\n` +
            `Receptionists have only view permission on staff (if exposed) and must NOT have permission to edit or delete any staff member. The Edit button and Delete button in the Actions column must be strictly hidden from the Receptionist end.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          isRbacFailed,
          `RBAC FAILURE: Edit and/or Delete button should not be visible from Receptionist end!\nDetails: ${failureDetails}\n${jiraMessage}`
        ).toBe(false);
      } else {
        console.log('[RBAC Check Passed] Edit and Delete buttons are strictly hidden from Receptionist end as expected.');
        expect(isRbacFailed).toBe(false);
      }
    });
  });
});
