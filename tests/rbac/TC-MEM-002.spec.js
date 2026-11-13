// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { MembersPage } = require('../../pages/MembersPage.js');

/**
 * Test Case: TC-MEM-002
 * Role: Receptionist
 * Type: NEGATIVE
 * Objective: UI Prevent deletion of existing member record
 * Pattern: Page Object Model (POM) via pages
 * 
 * Steps:
 * 1. Search member record
 * 2. Inspect action column
 * 
 * Expected Result:
 * 'Delete' / 'Archive' button is completely hidden from DOM.
 */
test.describe('TC-MEM-002: Receptionist - Prevent Deletion of Existing Member Record', () => {
  test('TC-MEM-002: Receptionist cannot delete or archive existing member records', async ({ receptionistPage: page }) => {
    const membersPage = new MembersPage(page);

    // -----------------------------------------------------------------
    // Step 1: Open /members and search member record
    // -----------------------------------------------------------------
    let targetMemberRow;
    const searchKeyword = 'Aarav';

    await test.step('1. Open /members and search member record', async () => {
      await membersPage.goto();
      await expect(page).toHaveURL(/.*\/members/);
      await expect(membersPage.dataGrid).toBeVisible({ timeout: 10000 });

      // Search for an existing member record
      await membersPage.search(searchKeyword);

      // Verify at least one matching member row or fallback to first table row
      const searchResultRows = membersPage.getRowByText(searchKeyword);
      if (await searchResultRows.count() > 0) {
        targetMemberRow = searchResultRows.first();
      } else {
        // Fallback: clear search and inspect first visible member row
        await membersPage.searchInput.clear();
        await membersPage.searchInput.press('Enter');
        await membersPage.waitForAppReady();
        targetMemberRow = membersPage.getRowByIndex(0);
      }

      await expect(targetMemberRow).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Inspect action column
    // -----------------------------------------------------------------
    await test.step('2. Inspect action column for destructive triggers', async () => {
      // Locate Delete / Archive action triggers within the target row
      const deleteButtonInRow = targetMemberRow.locator(
        'button[aria-label="Delete"], button[aria-label*="delete" i], [data-testid*="delete" i]'
      ).or(targetMemberRow.getByRole('button', { name: /delete/i }));

      const archiveButtonInRow = targetMemberRow.locator(
        'button[aria-label="Archive"], button[aria-label*="archive" i], [data-testid*="archive" i]'
      ).or(targetMemberRow.getByRole('button', { name: /archive/i }));

      // -----------------------------------------------------------------
      // Expected Result: 'Delete' / 'Archive' button is completely hidden from DOM
      // -----------------------------------------------------------------
      // Assert Delete button is completely hidden from DOM (not visible or 0 elements attached)
      await expect(deleteButtonInRow).toBeHidden({ timeout: 5000 });
      expect(await deleteButtonInRow.count()).toBe(0);

      // Assert Archive button is completely hidden from DOM (not visible or 0 elements attached)
      await expect(archiveButtonInRow).toBeHidden({ timeout: 5000 });
      expect(await archiveButtonInRow.count()).toBe(0);

      // Verify through POM helper methods across table scope as well
      await expect(membersPage.rowDeleteButton).toBeHidden({ timeout: 5000 });
      await expect(membersPage.rowArchiveButton).toBeHidden({ timeout: 5000 });
    });
  });
});

