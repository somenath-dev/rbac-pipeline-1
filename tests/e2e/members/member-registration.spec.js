// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');

/**
 * Test Case: TC-MEM-001
 * Role: Receptionist
 * Type: POSITIVE
 * Objective: UI Register new gym member via front-desk form
 * Pattern: Page Object Model (POM) via pages
 */
test.describe('TC-MEM-001: Receptionist - Member Registration Flow', () => {
  test(
    'TC-MEM-001: Receptionist registers a new gym member via front-desk form',
    { tag: ['@TC-MEM-001', '@receptionist', '@member-registration'] },
    async ({ receptionistPage: page }) => {
      const membersPage = new MembersPage(page);

      // -----------------------------------------------------------------
      // Step 1: Open /members
      // -----------------------------------------------------------------
      await test.step('1. Open /members', async () => {
        await membersPage.goto();
        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.addMemberButton).toBeVisible({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Step 2: Click '+ Add Member'
      // -----------------------------------------------------------------
      await test.step('2. Click "+ Add Member"', async () => {
        await membersPage.addMemberButton.click();
        await expect(membersPage.inputName).toBeVisible({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Step 3: Submit valid form
      // -----------------------------------------------------------------
      const randomSuffix = Math.random().toString(36).replace(/[^a-z]+/g, '').slice(0, 4);
      const capitalizedSuffix = randomSuffix.charAt(0).toUpperCase() + randomSuffix.slice(1).toLowerCase();
      const validMemberName = `Aarav Sharma ${capitalizedSuffix}`;
      const validPhone = `98${Date.now().toString().slice(-8)}`;

      const expectedMemberName = validMemberName
        .toLowerCase()
        .split(' ')
        .map(word => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');

      await test.step('3. Submit valid form', async () => {
        await membersPage.fillMemberDetails({
          name: validMemberName,
          phone: validPhone,
          gender: 'female',
        });

        await membersPage.submitMemberButton.click();
        await expect(membersPage.inputName).toBeHidden({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Expected Result: Member saved; displayed in recent entries list.
      // -----------------------------------------------------------------
      await test.step('Verify member saved and displayed in recent entries list', async () => {
        await membersPage.search(validMemberName);

        const memberRow = membersPage.getRowByText(validMemberName);
        await expect(memberRow.first()).toBeVisible({ timeout: 10000 });

        if (await membersPage.notNowButton.isVisible({ timeout: 5000 }).catch(() => false)) {
          await membersPage.notNowButton.click();
        }

        const memberNameCell = membersPage.getMemberCellName(validMemberName);
        await expect(memberNameCell.first()).toBeVisible({ timeout: 10000 });
        await expect(memberNameCell.first()).toHaveText(expectedMemberName);
      });
    }
  );
});
