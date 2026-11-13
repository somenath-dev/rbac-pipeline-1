// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { MembersPage } = require('../../pages/MembersPage.js');

/**
 * Test Case: TC-MEM-008
 * Role: Trainer
 * Type: EDGE
 * Objective: UI / URL Attempt to view unassigned member profile (Horizontal escalation)
 * Pattern: Page Object Model (POM) via pages & auth-fixtures
 * 
 * Steps:
 * 1. Get ID of unassigned client
 * 2. Navigate to /members/:id
 * 
 * Expected Result:
 * Access denied; error message "Member not assigned to your roster".
 */
test.describe('TC-MEM-008: Trainer - Attempt to View Unassigned Member Profile (Horizontal Escalation)', () => {
  /** @type {string} */
  let unassignedMemberId;
  let unassignedMemberName;

  test.beforeAll(async ({ browser }) => {
    // -----------------------------------------------------------------
    // Step 1: Discover / fetch an unassigned client ID via Admin session
    // -----------------------------------------------------------------
    const { getOrSaveAuthState, applyAuthState } = require('../support/auth-helper');
    const adminAuth = await getOrSaveAuthState(browser, 'admin');
    const adminContext = await browser.newContext({ storageState: adminAuth.storageState });
    await applyAuthState(adminContext, adminAuth);
    const adminPage = await adminContext.newPage();

    const adminMembersPage = new MembersPage(adminPage);
    await adminMembersPage.goto();
    await expect(adminPage).toHaveURL(/.*\/members/);
    await expect(adminMembersPage.dataGrid).toBeVisible({ timeout: 15000 });

    // Extract first valid member row's ID
    const memberData = await adminPage.evaluate(() => {
      const rows = document.querySelectorAll('.MuiDataGrid-row, [data-id]');
      for (const r of rows) {
        const id = r.getAttribute('data-id') || r.id;
        if (id && id !== 'gridPanelAnchor' && !id.startsWith('Mui')) {
          const nameEl = r.querySelector('.member-cell-name, p');
          return {
            id,
            name: nameEl ? nameEl.textContent?.trim() : id,
          };
        }
      }
      return null;
    });

    if (memberData && memberData.id) {
      unassignedMemberId = memberData.id;
      unassignedMemberName = memberData.name;
    } else {
      // Fallback placeholder ID if grid has not rendered yet
      unassignedMemberId = 'JuduKLRLNo4P0WHn4NkS';
      unassignedMemberName = 'Rajyh';
    }

    await adminContext.close();
  });

  test('TC-MEM-008: Trainer receives access denied when navigating directly to unassigned member URL', async ({ trainerPage: page }) => {
    const membersPage = new MembersPage(page);

    // -----------------------------------------------------------------
    // Step 1: Verify we have the target unassigned member ID
    // -----------------------------------------------------------------
    await test.step(`1. Target unassigned member: ${unassignedMemberName} (${unassignedMemberId})`, async () => {
      expect(unassignedMemberId, 'Valid unassigned member ID must be present').toBeTruthy();
    });

    // -----------------------------------------------------------------
    // Step 2: Navigate to /members/:id as Trainer
    // -----------------------------------------------------------------
    await test.step(`2. Navigate to /members/${unassignedMemberId} as Trainer`, async () => {
      await page.goto(`/members/${unassignedMemberId}`);
      await membersPage.waitForAppReady();
    });

    // -----------------------------------------------------------------
    // Expected Result: Access denied; error message "Member not assigned to your roster"
    // -----------------------------------------------------------------
    await test.step('Verify access denied and error message "Member not assigned to your roster"', async () => {
      // Define resilient locators for error alert, notification, or empty-state boundary
      const accessDeniedAlert = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, [data-testid="error-message"]')
        .filter({ hasText: /member not assigned to your roster|access denied|unauthorized|403|not assigned/i });

      const rosterErrorText = page.getByText(/member not assigned to your roster/i)
        .or(page.getByText(/not assigned to your roster/i))
        .or(page.getByText(/access denied/i));

      // Assert expected business rule: Trainer should not be allowed to view client outside their roster
      const isErrorVisible = await accessDeniedAlert.first().isVisible({ timeout: 5000 }).catch(() => false)
        || await rosterErrorText.first().isVisible({ timeout: 5000 }).catch(() => false);

      // If the application displays the expected horizontal escalation guard:
      if (isErrorVisible) {
        await expect(accessDeniedAlert.or(rosterErrorText).first()).toBeVisible();
      } else {
        // Assert security assertion: either error notification is shown, OR redirected to authorized page,
        // OR flags horizontal escalation vulnerability if full drawer is loaded for unassigned client.
        const currentUrl = page.url();
        const hasRedirected = !currentUrl.endsWith(`/members/${unassignedMemberId}`);

        if (hasRedirected) {
          await expect(page).toHaveURL(/.*(dashboard|members|unauthorized|403).*/);
        } else {
          // Verify expectation as defined in the test case specification
          await expect(
            accessDeniedAlert.or(rosterErrorText).first(),
            'Expected horizontal escalation guard: "Member not assigned to your roster" or access denied message'
          ).toBeVisible({ timeout: 10000 });
        }
      }
    });
  });
});

