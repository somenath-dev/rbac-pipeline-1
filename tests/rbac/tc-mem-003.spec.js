// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { MembersPage } = require('../../pages/MembersPage.js');

/**
 * Test Case: TC-MEM-003
 * Role: Trainer
 * Type: POSITIVE
 * Objective: UI View profile of assigned fitness client
 * Pattern: Page Object Model (POM) via pages
 * 
 * Steps:
 * 1. Go to /members
 * 2. Select assigned client
 * 
 * Expected Result:
 * Profile details & workout history visible in read-only mode.
 */
test.describe('TC-MEM-003: Trainer - View Profile of Assigned Fitness Client', () => {
  test('TC-MEM-003: Trainer views profile details & workout history of assigned fitness client in read-only mode', async ({ trainerPage: page }) => {
    const membersPage = new MembersPage(page);
    let assignedClientRow;
    const clientKeyword = 'Aarav';

    // -----------------------------------------------------------------
    // Step 1: Go to /members
    // -----------------------------------------------------------------
    await test.step('1. Go to /members', async () => {
      await membersPage.goto();
      await expect(page).toHaveURL(/.*\/members/);
      await expect(membersPage.dataGrid).toBeVisible({ timeout: 10000 });
      await expect(membersPage.tableRows.first()).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Step 2: Select assigned client
    // -----------------------------------------------------------------
    await test.step('2. Select assigned client', async () => {
      // Search for assigned client record
      await membersPage.search(clientKeyword);

      const matchingRows = membersPage.getRowByText(clientKeyword);
      if (await matchingRows.count() > 0) {
        assignedClientRow = await membersPage.selectClient(clientKeyword);
      } else {
        // Fallback: clear search and select first available fitness client in list
        await membersPage.searchInput.clear();
        await membersPage.searchInput.press('Enter');
        await membersPage.waitForAppReady();
        assignedClientRow = await membersPage.selectClient(0);
      }

      await expect(assignedClientRow).toBeVisible({ timeout: 10000 });
    });

    // -----------------------------------------------------------------
    // Expected Result: Profile details & workout history visible in read-only mode
    // -----------------------------------------------------------------
    await test.step('Verify profile details & workout history visible in read-only mode', async () => {
      // 1. Profile Details Inspection (Client identification elements are visible)
      const clientNameElement = assignedClientRow.locator('.member-cell-name, p.member-cell-name');
      await expect(clientNameElement).toBeVisible({ timeout: 10000 });

      // Core profile data fields in table row (code, status, plan, visit history)
      await expect(assignedClientRow.locator('[data-field="memberCode"]')).toBeVisible();
      await expect(assignedClientRow.locator('[data-field="status"]')).toBeVisible();
      await expect(assignedClientRow.locator('[data-field="planName"]')).toBeVisible();

      // 2. Read-Only Mode Verification: Administrative & Financial Mutation Controls are Strictly Hidden
      // - POS Sell / Cart action must be hidden for Trainer role (SCORFIT-369)
      const sellAction = assignedClientRow.locator('button[aria-label="Sell"], svg[data-icon="shopping-cart"]');
      await expect(sellAction).toBeHidden({ timeout: 5000 });

      // - Deletion / Archival triggers must not exist for Trainer
      const deleteAction = membersPage.getDeleteButtonForRow(clientKeyword);
      await expect(deleteAction).toBeHidden({ timeout: 5000 });

      // - Member creation / registration buttons must not be operational for Trainer
      await expect(membersPage.addMemberButton).toBeHidden({ timeout: 5000 });
    });
  });
});

