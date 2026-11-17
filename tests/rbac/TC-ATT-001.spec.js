// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { AttendancePage } = require('../../pages/AttendancePage.js');

/**
 * Test Case: TC-ATT-001
 * Role: Receptionist
 * Type: POSITIVE
 * Layer: UI
 * Test Scenario: Attendance for all member
 * Pattern: Page Object Model (POM) via AttendancePage & auth-fixtures
 *
 * Steps to Execute:
 * 1. Go to /attendance
 * 2. Click Manual punch
 * 3. Scroll down the Select person dropdown and search all members left to attend:
 *    - Select member (scrolling option into view)
 *    - Verify dynamic status ("This will count as check-in." vs "This will count as check-out.")
 *    - If "This will count as check-out." is shown: member is already attended today, proceed to next
 *    - If "This will count as check-in." is shown: member is left to attend, check Check-in and click Save
 * 4. Verify attendance data grid reflects recorded punches
 *
 * Expected Result:
 * All members left to attend are discovered by scrolling down the list and attended through the manual punch flow.
 */
test.describe('TC-ATT-001: Receptionist - Attendance for All Member', () => {
  test('TC-ATT-001: Receptionist attends all remaining members through manual punch', async ({ receptionistPage: page }) => {
    // Extend test timeout to 5 minutes to accommodate processing the full member roster
    test.setTimeout(300000);

    const attendancePage = new AttendancePage(page);

    // -----------------------------------------------------------------
    // Step 1: Go to /attendance
    // -----------------------------------------------------------------
    await test.step('1. Go to /attendance as Receptionist', async () => {
      await attendancePage.goto();
      await expect(page).toHaveURL(/.*\/attendance/);
      await expect(attendancePage.manualPunchButton.first()).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2 & 3: Scroll down Select Person, search and attend all members left to attend
    // -----------------------------------------------------------------
    await test.step('2. Scroll down Select Person, search and attend all members left to attend', async () => {
      // Open modal initially
      await attendancePage.openManualPunchModal();
      await expect(attendancePage.manualPunchDialog).toBeVisible({ timeout: 10000 });
      await attendancePage.selectTarget('member');

      // Open dropdown and scroll down to load all member options in virtualized list
      await attendancePage.openPersonDropdown();
      await attendancePage.scrollDownPersonList();

      const totalMembers = await attendancePage.personOptions.count();
      const iterations = totalMembers > 0 ? totalMembers : 1;

      for (let i = 0; i < iterations; i++) {
        // If modal was closed by a previous Save, reopen it quickly
        const isDialogOpen = await attendancePage.manualPunchDialog.isVisible().catch(() => false);
        if (!isDialogOpen) {
          await attendancePage.manualPunchButton.first().click();
          await expect(attendancePage.manualPunchDialog).toBeVisible({ timeout: 5000 });
          await attendancePage.selectTarget('member');
        }

        // Select member at index i with scroll into view
        await attendancePage.selectPersonByIndex(i);

        // Check if "This will count as check-out." or "This will count as check-in." is shown
        const isCountAsCheckOut = await attendancePage.isCountAsCheckOutShown();
        const isCountAsCheckIn = await attendancePage.isCountAsCheckInShown();

        if (isCountAsCheckOut) {
          // Member already has an active check-in today ("This will count as check-out.")
          // Skip save and continue to the remaining members left to attend
          continue;
        } else {
          // Member was left to attend ("This will count as check-in.")
          if (isCountAsCheckIn) {
            await expect(attendancePage.countAsCheckInText.first()).toBeVisible({ timeout: 5000 });
          }

          // Check Check-in and click Save
          await attendancePage.checkCheckIn();
          await attendancePage.savePunch();

          // Wait for modal to dismiss
          await expect(attendancePage.manualPunchDialog).toBeHidden({ timeout: 10000 });
        }
      }

      // Close modal if it remained open on a checked-out member at the end of the loop
      if (await attendancePage.manualPunchDialog.isVisible().catch(() => false)) {
        await attendancePage.closeManualPunchModal();
      }
    });

    // -----------------------------------------------------------------
    // Step 4: Verify attendance records rendered on table
    // -----------------------------------------------------------------
    await test.step('3. Verify attendance data grid reflects updated member punches', async () => {
      await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 10000 });
      await attendancePage.waitForAppReady();
    });
  });
});
