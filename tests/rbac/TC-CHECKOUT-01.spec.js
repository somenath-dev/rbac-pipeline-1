// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { AttendancePage } = require('../../pages/AttendancePage.js');

/**
 * Test Case: TC-CHECKOUT-01
 * Role: Manager
 * Type: POSITIVE
 * Layer: UI
 * Test Scenario: Checked out all member
 * Pattern: Page Object Model (POM) via AttendancePage & auth-fixtures
 *
 * Steps to Execute:
 * 1. Go to Attendance page (/attendance)
 * 2. In members table (select Members filter)
 * 3. Find a button Check-out
 * 4. Click the Check-out button
 * 5. In confirmation dialog or alert dialog box, click "Check Out" button
 * 6. Check out all the members
 *
 * Expected Result:
 * Manager locates members with 'IN' status, clicks the row-level Check-out button,
 * confirms check-out in the confirmation/alert dialog by clicking "Check Out",
 * and repeats until all members are checked out.
 */
test.describe('TC-CHECKOUT-01: Manager - Check Out All Members', () => {
  test('TC-CHECKOUT-01: Manager checks out all members from attendance members table', async ({ managerPage: page }) => {
    // Extend test timeout to 5 minutes to accommodate processing multiple members
    test.setTimeout(300000);

    const attendancePage = new AttendancePage(page);

    // -----------------------------------------------------------------
    // Step 1: Go to /attendance as Manager
    // -----------------------------------------------------------------
    await test.step('1. Navigate to /attendance as Manager', async () => {
      await attendancePage.goto();
      await expect(page).toHaveURL(/.*\/attendance/);
      await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 15000 });
    });

    // -----------------------------------------------------------------
    // Step 2: In Members table (switch filter to Members)
    // -----------------------------------------------------------------
    await test.step('2. Filter Attendance by Members category', async () => {
      await attendancePage.filterByMembers();
      await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 10000 });
      await attendancePage.waitForAppReady();
    });

    // -----------------------------------------------------------------
    // Step 3, 4, 5 & 6: Find Check-out button, click Check Out in confirmation dialog, check out all members
    // -----------------------------------------------------------------
    await test.step('3. Locate Check-out button, click Check Out in confirmation dialog, and check out all members', async () => {
      let checkedOutCount = 0;

      while (true) {
        // Find row currently having status 'IN'
        const inStatusCell = page.locator('.MuiDataGrid-row')
          .filter({ has: page.locator('[data-field="status"], .MuiDataGrid-cell').filter({ hasText: /^in$/i }) })
          .first();

        const isInRowVisible = await inStatusCell.isVisible({ timeout: 2500 }).catch(() => false);

        if (isInRowVisible) {
          // Locate the Check-out button on the row (aria-label="Check-out" / data-testid="attendance-check-out")
          const checkOutBtn = inStatusCell.getByRole('button', { name: /check-?out/i })
            .or(inStatusCell.locator('button[data-testid="attendance-check-out"], button[aria-label*="check-?out" i]'))
            .or(attendancePage.getCheckOutButtonForRow(inStatusCell));

          await expect(checkOutBtn.first()).toBeVisible({ timeout: 5000 });
          await checkOutBtn.first().click();

          // Locate confirmation dialog or alert dialog box: dialog "Check Out"
          const confirmDialog = page.getByRole('dialog', { name: /check out/i })
            .or(page.getByRole('alertdialog', { name: /check out/i }))
            .or(page.locator('.MuiDialog-root').filter({ hasText: /check out/i }));

          await expect(confirmDialog.first()).toBeVisible({ timeout: 5000 });

          // Click "Check Out" button from confirmation dialog or alert dialog box
          const confirmCheckOutBtn = confirmDialog.first().getByRole('button', { name: /^check out$/i })
            .or(confirmDialog.first().getByRole('button', { name: /check-?out/i }));

          await expect(confirmCheckOutBtn.first()).toBeVisible({ timeout: 5000 });
          await confirmCheckOutBtn.first().click();

          // Wait for confirmation dialog to be hidden
          await expect(confirmDialog.first()).toBeHidden({ timeout: 10000 });

          checkedOutCount++;
          await attendancePage.waitForAppReady();
          await page.waitForTimeout(500);
          continue;
        }

        // Fallback: Check if any check-out button is present across rows
        const fallbackCheckOutBtn = attendancePage.dataGrid
          .getByRole('button', { name: /check-?out/i })
          .or(attendancePage.dataGrid.locator('button[aria-label*="check-?out" i], button[data-testid="attendance-check-out"]'))
          .first();

        const isFallbackBtnVisible = await fallbackCheckOutBtn.isVisible({ timeout: 2000 }).catch(() => false);
        if (isFallbackBtnVisible) {
          await fallbackCheckOutBtn.click();

          // Locate confirmation dialog or alert dialog box: dialog "Check Out"
          const confirmDialog = page.getByRole('dialog', { name: /check out/i })
            .or(page.getByRole('alertdialog', { name: /check out/i }))
            .or(page.locator('.MuiDialog-root').filter({ hasText: /check out/i }));

          await expect(confirmDialog.first()).toBeVisible({ timeout: 5000 });

          // Click "Check Out" button from confirmation dialog or alert dialog box
          const confirmCheckOutBtn = confirmDialog.first().getByRole('button', { name: /^check out$/i })
            .or(confirmDialog.first().getByRole('button', { name: /check-?out/i }));

          await expect(confirmCheckOutBtn.first()).toBeVisible({ timeout: 5000 });
          await confirmCheckOutBtn.first().click();

          // Wait for confirmation dialog to be hidden
          await expect(confirmDialog.first()).toBeHidden({ timeout: 10000 });

          checkedOutCount++;
          await attendancePage.waitForAppReady();
          await page.waitForTimeout(500);
          continue;
        }

        // No more checked-in members found
        break;
      }

      console.log(`Successfully checked out ${checkedOutCount} members.`);
    });

    // -----------------------------------------------------------------
    // Final Assertion: Verify no active 'IN' rows remain in Members view
    // -----------------------------------------------------------------
    await test.step('4. Verify all active members are checked out', async () => {
      const remainingInRow = page.locator('.MuiDataGrid-row')
        .filter({ has: page.locator('[data-field="status"], .MuiDataGrid-cell').filter({ hasText: /^in$/i }) });

      await expect(remainingInRow).toHaveCount(0, { timeout: 10000 });
    });
  });
});
