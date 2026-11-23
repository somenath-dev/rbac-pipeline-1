// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { AttendancePage } = require('../../../pages/AttendancePage.js');

/**
 * Attendance Management Suite.
 * Covers:
 * - TC-ATT-001: Receptionist manual punch for all members
 * - TC-CHECKOUT-01: Manager check out all members
 */
test.describe('Attendance Management Suite', () => {
  // -----------------------------------------------------------------
  // TC-ATT-001: Receptionist manual punch
  // -----------------------------------------------------------------
  test(
    'TC-ATT-001: Receptionist attends all remaining members through manual punch',
    { tag: ['@TC-ATT-001', '@receptionist', '@attendance'] },
    async ({ receptionistPage: page }) => {
      test.setTimeout(300000);
      const attendancePage = new AttendancePage(page);

      await test.step('1. Go to /attendance as Receptionist', async () => {
        await attendancePage.goto();
        await expect(page).toHaveURL(/.*\/attendance/);
        await expect(attendancePage.manualPunchButton.first()).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Scroll down Select Person, search and attend all members left to attend', async () => {
        await attendancePage.openManualPunchModal();
        await expect(attendancePage.manualPunchDialog).toBeVisible({ timeout: 10000 });
        await attendancePage.selectTarget('member');

        await attendancePage.openPersonDropdown();
        await attendancePage.scrollDownPersonList();

        const totalMembers = await attendancePage.personOptions.count();
        const iterations = totalMembers > 0 ? totalMembers : 1;

        for (let i = 0; i < iterations; i++) {
          const isDialogOpen = await attendancePage.manualPunchDialog.isVisible().catch(() => false);
          if (!isDialogOpen) {
            await attendancePage.manualPunchButton.first().click();
            await expect(attendancePage.manualPunchDialog).toBeVisible({ timeout: 5000 });
            await attendancePage.selectTarget('member');
          }

          await attendancePage.selectPersonByIndex(i);

          const isCountAsCheckOut = await attendancePage.isCountAsCheckOutShown();
          const isCountAsCheckIn = await attendancePage.isCountAsCheckInShown();

          if (isCountAsCheckOut) {
            continue;
          } else {
            if (isCountAsCheckIn) {
              await expect(attendancePage.countAsCheckInText.first()).toBeVisible({ timeout: 5000 });
            }

            await attendancePage.checkCheckIn();
            await attendancePage.savePunch();

            await expect(attendancePage.manualPunchDialog).toBeHidden({ timeout: 10000 });
          }
        }

        if (await attendancePage.manualPunchDialog.isVisible().catch(() => false)) {
          await attendancePage.closeManualPunchModal();
        }
      });

      await test.step('3. Verify attendance data grid reflects updated member punches', async () => {
        await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 10000 });
        await attendancePage.waitForAppReady();
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-CHECKOUT-01: Manager check-out all members
  // -----------------------------------------------------------------
  test(
    'TC-CHECKOUT-01: Manager checks out all members from attendance members table',
    { tag: ['@TC-CHECKOUT-01', '@manager', '@attendance-checkout'] },
    async ({ managerPage: page }) => {
      test.setTimeout(300000);
      const attendancePage = new AttendancePage(page);

      await test.step('1. Navigate to /attendance as Manager', async () => {
        await attendancePage.goto();
        await expect(page).toHaveURL(/.*\/attendance/);
        await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 15000 });
      });

      await test.step('2. Filter Attendance by Members category', async () => {
        await attendancePage.filterByMembers();
        await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 10000 });
        await attendancePage.waitForAppReady();
      });

      await test.step('3. Locate Check-out button, click Check Out in confirmation dialog, and check out all members', async () => {
        let checkedOutCount = 0;

        while (true) {
          const inStatusCell = page.locator('.MuiDataGrid-row')
            .filter({ has: page.locator('[data-field="status"], .MuiDataGrid-cell').filter({ hasText: /^in$/i }) })
            .first();

          const isInRowVisible = await inStatusCell.isVisible({ timeout: 2500 }).catch(() => false);

          if (isInRowVisible) {
            const checkOutBtn = inStatusCell.getByRole('button', { name: /check-?out/i })
              .or(inStatusCell.locator('button[data-testid="attendance-check-out"], button[aria-label*="check-?out" i]'))
              .or(attendancePage.getCheckOutButtonForRow(inStatusCell));

            await expect(checkOutBtn.first()).toBeVisible({ timeout: 5000 });
            await checkOutBtn.first().click();

            const confirmDialog = page.getByRole('dialog', { name: /check out/i })
              .or(page.getByRole('alertdialog', { name: /check out/i }))
              .or(page.locator('.MuiDialog-root').filter({ hasText: /check out/i }));

            await expect(confirmDialog.first()).toBeVisible({ timeout: 5000 });

            const confirmCheckOutBtn = confirmDialog.first().getByRole('button', { name: /^check out$/i })
              .or(confirmDialog.first().getByRole('button', { name: /check-?out/i }));

            await expect(confirmCheckOutBtn.first()).toBeVisible({ timeout: 5000 });
            await confirmCheckOutBtn.first().click();

            await expect(confirmDialog.first()).toBeHidden({ timeout: 10000 });

            checkedOutCount++;
            await attendancePage.waitForAppReady();
            await page.waitForTimeout(500);
            continue;
          }

          const fallbackCheckOutBtn = attendancePage.dataGrid
            .getByRole('button', { name: /check-?out/i })
            .or(attendancePage.dataGrid.locator('button[aria-label*="check-?out" i], button[data-testid="attendance-check-out"]'))
            .first();

          const isFallbackBtnVisible = await fallbackCheckOutBtn.isVisible({ timeout: 2000 }).catch(() => false);
          if (isFallbackBtnVisible) {
            await fallbackCheckOutBtn.click();

            const confirmDialog = page.getByRole('dialog', { name: /check out/i })
              .or(page.getByRole('alertdialog', { name: /check out/i }))
              .or(page.locator('.MuiDialog-root').filter({ hasText: /check out/i }));

            await expect(confirmDialog.first()).toBeVisible({ timeout: 5000 });

            const confirmCheckOutBtn = confirmDialog.first().getByRole('button', { name: /^check out$/i })
              .or(confirmDialog.first().getByRole('button', { name: /check-?out/i }));

            await expect(confirmCheckOutBtn.first()).toBeVisible({ timeout: 5000 });
            await confirmCheckOutBtn.first().click();

            await expect(confirmDialog.first()).toBeHidden({ timeout: 10000 });

            checkedOutCount++;
            await attendancePage.waitForAppReady();
            await page.waitForTimeout(500);
            continue;
          }

          break;
        }

        console.log(`Successfully checked out ${checkedOutCount} members.`);
      });

      await test.step('4. Verify all active members are checked out', async () => {
        const remainingInRow = page.locator('.MuiDataGrid-row')
          .filter({ has: page.locator('[data-field="status"], .MuiDataGrid-cell').filter({ hasText: /^in$/i }) });

        await expect(remainingInRow).toHaveCount(0, { timeout: 10000 });
      });
    }
  );
});
