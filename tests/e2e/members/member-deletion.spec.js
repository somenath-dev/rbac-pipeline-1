// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');

/**
 * Member Deletion & Archival Permissions Suite.
 * Covers:
 * - TC-MEM-002: Receptionist cannot delete or archive existing member records
 * - TC-MEM-007: Admin permanently deletes duplicate or test member record
 */
test.describe('Member Deletion & Archival Suite', () => {
  // -----------------------------------------------------------------
  // TC-MEM-002: Receptionist cannot delete
  // -----------------------------------------------------------------
  test(
    'TC-MEM-002: Receptionist cannot delete or archive existing member records',
    { tag: ['@TC-MEM-002', '@receptionist', '@member-deletion-restriction'] },
    async ({ receptionistPage: page }) => {
      const membersPage = new MembersPage(page);
      let targetMemberRow;
      const searchKeyword = 'Aarav';

      await test.step('1. Open /members and search member record', async () => {
        await membersPage.goto();
        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.dataGrid).toBeVisible({ timeout: 10000 });

        await membersPage.search(searchKeyword);
        const searchResultRows = membersPage.getRowByText(searchKeyword);
        if (await searchResultRows.count() > 0) {
          targetMemberRow = searchResultRows.first();
        } else {
          await membersPage.searchInput.clear();
          await membersPage.searchInput.press('Enter');
          await membersPage.waitForAppReady();
          targetMemberRow = membersPage.getRowByIndex(0);
        }

        await expect(targetMemberRow).toBeVisible({ timeout: 10000 });
      });

      await test.step('2. Inspect action column for destructive triggers', async () => {
        const deleteButtonInRow = targetMemberRow.locator(
          'button[aria-label="Delete"], button[aria-label*="delete" i], [data-testid*="delete" i]'
        ).or(targetMemberRow.getByRole('button', { name: /delete/i }));

        const archiveButtonInRow = targetMemberRow.locator(
          'button[aria-label="Archive"], button[aria-label*="archive" i], [data-testid*="archive" i]'
        ).or(targetMemberRow.getByRole('button', { name: /archive/i }));

        await expect(deleteButtonInRow).toBeHidden({ timeout: 5000 });
        expect(await deleteButtonInRow.count()).toBe(0);

        await expect(archiveButtonInRow).toBeHidden({ timeout: 5000 });
        expect(await archiveButtonInRow.count()).toBe(0);

        await expect(membersPage.rowDeleteButton).toBeHidden({ timeout: 5000 });
        await expect(membersPage.rowArchiveButton).toBeHidden({ timeout: 5000 });
      });
    }
  );

  // -----------------------------------------------------------------
  // TC-MEM-007: Admin permanently deletes record
  // -----------------------------------------------------------------
  test(
    'TC-MEM-007: Admin permanently deletes duplicate or test member record',
    { tag: ['@TC-MEM-007', '@admin', '@member-deletion'] },
    async ({ adminPage: page }) => {
      const membersPage = new MembersPage(page);
      const testMemberName = `TestAutoDelete_${Date.now()}`;
      const testPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

      await test.step('Pre-condition: Create a temporary test member record', async () => {
        await membersPage.goto();
        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.addMemberButton).toBeVisible({ timeout: 15000 });

        await membersPage.openAddMemberDialog();
        await membersPage.fillMemberDetails({
          name: testMemberName,
          phone: testPhone,
        });

        await membersPage.submitMemberButton.click();
        await expect(membersPage.addMemberDialog).toBeHidden({ timeout: 15000 });
        await membersPage.waitForAppReady();
      });

      let memberRow;
      await test.step('1. Locate test member and click "Delete Member"', async () => {
        await membersPage.search(testMemberName);
        memberRow = membersPage.getRowByText(testMemberName).first();
        await expect(memberRow).toBeVisible({ timeout: 10000 });

        const deleteBtnInRow = memberRow.locator(
          'button[aria-label*="delete" i], button[data-testid*="delete" i]'
        ).or(memberRow.getByRole('button', { name: /delete/i }));

        if (await deleteBtnInRow.isVisible({ timeout: 3000 }).catch(() => false)) {
          await deleteBtnInRow.click();
        } else {
          await memberRow.click();
          await membersPage.waitForAppReady();

          const drawer = membersPage.memberDetailsDrawer;
          await expect(drawer).toBeVisible({ timeout: 10000 });

          const deleteMemberBtn = drawer.getByRole('button', { name: /delete member|delete/i })
            .or(drawer.locator('button[aria-label*="delete" i]'))
            .or(page.getByRole('button', { name: /delete member/i }));

          await expect(deleteMemberBtn).toBeVisible({ timeout: 10000 });
          await deleteMemberBtn.click();
        }
      });

      await test.step('2. Confirm modal alert and verify member removed', async () => {
        const confirmDialog = page.getByRole('alertdialog')
          .or(page.getByRole('dialog'))
          .filter({ hasText: /delete|confirm|permanently/i });

        await expect(confirmDialog).toBeVisible({ timeout: 10000 });

        const confirmDeleteBtn = confirmDialog.getByRole('button', { name: /delete|confirm|yes/i })
          .filter({ hasNotText: /cancel/i });

        const [response] = await Promise.all([
          page.waitForResponse(
            (res) => (res.url().includes('/members') || res.url().includes('delete') || res.url().includes('Member')) &&
              [200, 204].includes(res.status()),
            { timeout: 15000 }
          ).catch(() => null),
          confirmDeleteBtn.click(),
        ]);

        if (response) {
          expect([200, 204]).toContain(response.status());
        }

        await expect(confirmDialog).toBeHidden({ timeout: 15000 });
        await membersPage.waitForAppReady();

        await membersPage.search(testMemberName);
        await expect(membersPage.getRowByText(testMemberName)).toHaveCount(0);
      });
    }
  );
});
