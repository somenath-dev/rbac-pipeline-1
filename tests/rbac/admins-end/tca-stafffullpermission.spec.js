// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { StaffPage } = require('../../../pages/StaffPage.js');
const { jiraService } = require('../../support/jira-helper.js');
const path = require('path');
const fs = require('fs');

/**
 * Test Case: TCA-STF-FULL-001 / tca-stafffullpermission
 * Role: Admin
 * Type: POSITIVE (Full Administrative Permission: Edit -> Save -> Screenshot -> Delete)
 * Layer: UI & DataGrid
 *
 * Steps to Execute:
 * 1. Navigate to /staff workspace as Admin
 * 2. Select first staff row in the table
 * 3. In the Actions column, click Edit button
 * 4. Edit staff details
 * 5. Take a screenshot of the edit staff dialog
 * 6. Save the staff details and verify persistence
 * 7. Click delete button for the current staff member
 * 8. Click the confirmation dialogue delete button and verify staff is deleted
 *
 * Failure / Jira Condition:
 * If Admin cannot edit, save, or delete the staff member, fail the test and log a Jira ticket.
 */
test.describe('Admin End - Staff Full Lifecycle: Edit, Save & Delete', () => {
  test('tca-stafffullpermission: Admin edits, screenshots, saves, and deletes the first staff member in table', async ({ adminPage: page }) => {
    test.setTimeout(180000);

    const staffPage = new StaffPage(page);
    const timestamp = Date.now().toString().slice(-4);

    let currentPhase = 'Initialization';
    let failureReason = '';
    let isFullyCompleted = false;

    let targetStaffName = '';
    let updatedStaffName = '';
    let screenshotFile = '';

    try {
      // -----------------------------------------------------------------
      // Step 1: Go to /staff workspace
      // -----------------------------------------------------------------
      currentPhase = 'Navigate to /staff';
      await test.step('1. Navigate to /staff workspace as Admin', async () => {
        await staffPage.goto();
        await expect(page).toHaveURL(/.*\/staff/);
        await expect(staffPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
        await expect(staffPage.tableRows.first()).toBeVisible({ timeout: 15000 });
      });

      // -----------------------------------------------------------------
      // Step 2: First staff of table -> action column -> click Edit button
      // -----------------------------------------------------------------
      currentPhase = 'Open Edit Staff';
      const firstRow = staffPage.tableRows.first();

      await test.step('2. Locate first staff row and click Edit button in action column', async () => {
        // Extract identifier from the first staff row
        const cellText = await firstRow.locator('.MuiDataGrid-cell').first().innerText().catch(() => '');
        targetStaffName = cellText.split('\n')[0].trim() || 'Staff';
        updatedStaffName = `${targetStaffName.replace(/\s+Updated.*$/, '')} Updated ${timestamp}`;

        // Locate and click the Edit button in the Actions column of the first row
        const editBtn = staffPage.getEditButtonForRow(firstRow);
        await expect(editBtn.first()).toBeVisible({ timeout: 10000 });
        await editBtn.first().click();

        // Verify Staff details dialog appears
        await expect(staffPage.staffDialog.first()).toBeVisible({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Step 3: Edit staff details and capture screenshot
      // -----------------------------------------------------------------
      currentPhase = 'Edit Staff & Capture Screenshot';
      await test.step('3. Edit staff details and capture screenshot', async () => {
        // Edit staff details (update name)
        await staffPage.fillStaffDetails({ name: updatedStaffName });
        await page.waitForTimeout(500);

        // Ensure screenshot directory exists
        const screenshotsDir = path.resolve(process.cwd(), 'test-results', 'screenshots');
        if (!fs.existsSync(screenshotsDir)) {
          fs.mkdirSync(screenshotsDir, { recursive: true });
        }

        // Click a screenshot of the edit staff dialog
        screenshotFile = path.join(screenshotsDir, `edit-staff-${timestamp}.png`);
        await page.screenshot({ path: screenshotFile, fullPage: true });
        console.log(`[Screenshot Captured] Edit staff screenshot saved to: ${screenshotFile}`);
      });

      // -----------------------------------------------------------------
      // Step 4: Save edited staff details
      // -----------------------------------------------------------------
      currentPhase = 'Save Edited Staff';
      await test.step('4. Save edited staff details and verify update in table', async () => {
        // Click Save button and wait for dialog dismissal
        await staffPage.submitStaffForm();

        // Verify updated staff row is reflected in the table
        const updatedRow = staffPage.getRow(updatedStaffName).first();
        await expect(updatedRow).toBeVisible({ timeout: 15000 });
      });

      // -----------------------------------------------------------------
      // Step 5: Delete current staff member via confirmation dialogue
      // -----------------------------------------------------------------
      currentPhase = 'Delete Staff';
      await test.step('5. Click delete button, confirm in dialogue, and delete current staff', async () => {
        // Locate the current staff member's row
        const currentRow = staffPage.getRow(updatedStaffName).first();
        await expect(currentRow).toBeVisible({ timeout: 10000 });

        // Open 'more' overflow menu in the action column
        const moreBtn = staffPage.getMoreButtonForRow(currentRow);
        await expect(moreBtn.first()).toBeVisible({ timeout: 10000 });
        await moreBtn.first().click();

        // Click Delete option in popover menu
        await expect(staffPage.popoverMenu.first()).toBeVisible({ timeout: 5000 });
        await expect(staffPage.menuItemDelete.first()).toBeVisible({ timeout: 5000 });
        await staffPage.menuItemDelete.first().click();

        // Verify confirmation dialogue is visible
        await expect(staffPage.deleteConfirmDialog.first()).toBeVisible({ timeout: 10000 });

        // Click the confirmation dialogue delete button
        await staffPage.confirmDeleteButton.first().click();

        // Verify confirmation dialogue is dismissed
        await expect(staffPage.deleteConfirmDialog.first()).toBeHidden({ timeout: 15000 });

        // Verify the deleted staff member is removed from the table
        await page.waitForTimeout(2000);
        const deletedRow = staffPage.getRow(updatedStaffName);
        await expect(deletedRow).toBeHidden({ timeout: 10000 });

        isFullyCompleted = true;
      });
    } catch (err) {
      isFullyCompleted = false;
      failureReason = `Phase: ${currentPhase} — Error: ${err.message || String(err)}`;
      console.error(`[Admin Full Permission Failure] ${failureReason}`);
    }

    // -----------------------------------------------------------------
    // Step 6: Verify Admin operations succeeded; log Jira bug on failure
    // -----------------------------------------------------------------
    await test.step('6. Verify all Admin operations completed successfully', async () => {
      if (!isFullyCompleted) {
        // Automatically create a Jira Bug ticket
        const jiraBug = await jiraService.createBug({
          summary: `Admin Staff Management Defect: Admin unable to complete staff lifecycle at ${currentPhase}`,
          description: `Defect Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Admin\n` +
            `Test Case: tca-stafffullpermission.spec.js\n\n` +
            `Failed Phase: ${currentPhase}\n` +
            `Failure Details:\n${failureReason}\n\n` +
            `Expected Behavior:\n` +
            `Admin must be able to select the first staff row, click Edit in the Actions column, edit details, take screenshot, save changes, and subsequently click delete and confirm in dialogue to delete the staff member.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          isFullyCompleted,
          `ADMIN FULL PERMISSION FAILURE: Failed at ${currentPhase}!\nDetails: ${failureReason}\n${jiraMessage}`
        ).toBe(true);
      } else {
        console.log('[Admin Full Permission Passed] Admin successfully edited, screenshotted, saved, and deleted staff member.');
        expect(isFullyCompleted).toBe(true);
      }
    });
  });
});
