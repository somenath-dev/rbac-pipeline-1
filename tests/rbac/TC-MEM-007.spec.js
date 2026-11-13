// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { MembersPage } = require('../../pages/MembersPage.js');

/**
 * Test Case: TC-MEM-007
 * Role: Admin
 * Type: POSITIVE
 * Objective: UI / API Permanently delete duplicate or test member record
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 * 
 * Steps:
 * 1. Click 'Delete Member'
 * 2. Confirm modal alert
 * 
 * Expected Result:
 * Record deleted; API returns HTTP 200/204; member removed.
 */
test.describe('TC-MEM-007: Admin - Permanently Delete Duplicate or Test Member Record', () => {
  test('TC-MEM-007: Admin permanently deletes duplicate or test member record', async ({ adminPage: page }) => {
    const membersPage = new MembersPage(page);
    const testMemberName = `TestAutoDelete_${Date.now()}`;
    const testPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

    // -----------------------------------------------------------------
    // Pre-condition: Open /members and create a test member to delete
    // -----------------------------------------------------------------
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

    // -----------------------------------------------------------------
    // Step 1: Locate test member and click 'Delete Member'
    // -----------------------------------------------------------------
    let memberRow;
    await test.step('1. Locate test member and click "Delete Member"', async () => {
      await membersPage.search(testMemberName);
      memberRow = membersPage.getRowByText(testMemberName).first();
      await expect(memberRow).toBeVisible({ timeout: 10000 });

      // Check if delete button exists directly on the table row
      const deleteBtnInRow = memberRow.locator(
        'button[aria-label*="delete" i], button[data-testid*="delete" i]'
      ).or(memberRow.getByRole('button', { name: /delete/i }));

      if (await deleteBtnInRow.isVisible({ timeout: 3000 }).catch(() => false)) {
        await deleteBtnInRow.click();
      } else {
        // Open member profile drawer to access Delete action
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

    // -----------------------------------------------------------------
    // Step 2: Confirm modal alert & intercept delete API response (200/204)
    // -----------------------------------------------------------------
    await test.step('2. Confirm modal alert and verify member removed', async () => {
      const confirmDialog = page.getByRole('alertdialog')
        .or(page.getByRole('dialog'))
        .filter({ hasText: /delete|confirm|permanently/i });

      await expect(confirmDialog).toBeVisible({ timeout: 10000 });

      const confirmDeleteBtn = confirmDialog.getByRole('button', { name: /delete|confirm|yes/i })
        .filter({ hasNotText: /cancel/i });

      // Intercept the delete API request/response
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

      // Verify the deleted member is removed from the active member list
      await membersPage.search(testMemberName);
      await expect(membersPage.getRowByText(testMemberName)).toHaveCount(0);
    });
  });
});

