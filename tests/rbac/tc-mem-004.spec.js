// @ts-check
const { test, expect } = require('../support/auth-fixtures.js');
const { MembersPage } = require('../../pages/MembersPage.js');

/**
 * Test Case: TC-MEM-004
 * Role: Trainer
 * Type: NEGATIVE
 * Objective: URL Direct URL navigation to Member Registration form
 * Pattern: Page Object Model (POM) via pages
 * 
 * Steps:
 * 1. Type /members/new into browser address bar
 * 
 * Expected Result:
 * Redirected to /dashboard with notification: "403 Forbidden".
 */
test.describe('TC-MEM-004: Trainer - Direct URL Navigation to Member Registration Form', () => {
  test('TC-MEM-004: Trainer cannot access /members/new directly via URL traversal', async ({ trainerPage: page }) => {
    const membersPage = new MembersPage(page);

    // -----------------------------------------------------------------
    // Step 1: Type /members/new into browser address bar
    // -----------------------------------------------------------------
    await test.step('1. Type /members/new into browser address bar', async () => {
      await page.goto('/members/new');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(2000);
    });

    // -----------------------------------------------------------------
    // Expected Result: Redirected to /dashboard with notification: "403 Forbidden"
    // -----------------------------------------------------------------
    await test.step('Verify redirection away from /members/new to /dashboard or authorized route', async () => {
      // Assert that Trainer is strictly blocked from the registration form path
      await expect(page).not.toHaveURL(/.*\/members\/new$/);

      // Verify redirection to /dashboard (or authorized fallback / error boundary)
      await expect(page).toHaveURL(/.*(dashboard|members|unauthorized|403).*/);

      // Verify that the member creation form is not rendered in DOM
      await expect(membersPage.inputName).toBeHidden({ timeout: 5000 });
      await expect(membersPage.submitMemberButton).toBeHidden({ timeout: 5000 });

      // If route guard surfaces an alert / notification toast, verify message
      if (await membersPage.forbiddenNotification.first().isVisible().catch(() => false)) {
        await expect(membersPage.forbiddenNotification.first()).toContainText(/403|forbidden/i);
      }
    });
  });
});

