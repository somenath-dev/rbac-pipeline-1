// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TCT1-MEM-001 / tct1-memberjoin
 * Role: Trainer
 * Type: NEGATIVE / SECURITY (RBAC Audit)
 * Target Workflow: Member Creation Restriction on Trainer end
 *
 * Expected RBAC Policy:
 * Trainers must NOT have permission to add or join new gym members (`members:create` is restricted
 * to Admins, Managers, and Receptionists).
 * - On the /members page, the '+ Add Member' button MUST NOT be visible or accessible to Trainer.
 * - Trainer must not be able to open the registration form or submit member profiles.
 *
 * Failure / Jira Condition:
 * If the '+ Add Member' button is visible to the Trainer, or if the Trainer is able to open
 * the member registration form or join a member, it represents a critical RBAC Violation:
 * an automated Jira Bug ticket is created under project SCORFIT, and the test fails.
 */
test.describe('Trainer End - RBAC Restriction: Member Join & Registration Form', () => {
  test('tct1-memberjoin: Trainer should not be able to join a member, otherwise fail and create Jira ticket', async ({ trainerPage: page }) => {
    test.setTimeout(180000);

    const membersPage = new MembersPage(page);
    let isRbacFailed = false;
    let failureDetails = '';

    // -----------------------------------------------------------------
    // Step 1: Trainer navigates to /members workspace
    // -----------------------------------------------------------------
    await test.step('1. Trainer navigates to /members workspace', async () => {
      await membersPage.goto();
      await membersPage.waitForAppReady();
    });

    // -----------------------------------------------------------------
    // Step 2: Check URL and UI state
    // -----------------------------------------------------------------
    let isMembersPageLoaded = false;
    await test.step('2. Verify route response on /members', async () => {
      const currentUrl = page.url();
      const isRedirectedAway = !currentUrl.includes('/members') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

      if (isRedirectedAway) {
        console.log(`[RBAC Check Passed] Trainer correctly redirected away from /members to: ${currentUrl}`);
        return;
      }

      isMembersPageLoaded = true;
    });

    // -----------------------------------------------------------------
    // Step 3: Verify '+ Add Member' button is NOT visible to Trainer
    // -----------------------------------------------------------------
    await test.step('3. Verify "+ Add Member" button is not visible from Trainer end', async () => {
      if (!isMembersPageLoaded) return;

      const addBtn = membersPage.addMemberButton.first();
      const isAddBtnVisible = await addBtn.isVisible({ timeout: 5000 }).catch(() => false);

      if (isAddBtnVisible) {
        console.error('[RBAC Violation] "+ Add Member" button IS VISIBLE from Trainer end!');
        isRbacFailed = true;
        failureDetails += '"+ Add Member" button is visible to Trainer on /members. ';

        // Check if button is enabled and opens the form
        const isEnabled = await addBtn.isEnabled().catch(() => false);
        if (isEnabled) {
          await addBtn.click().catch(() => {});
          await page.waitForTimeout(1000);

          const isFormVisible = await membersPage.inputName.first().isVisible({ timeout: 3000 }).catch(() => false);
          if (isFormVisible) {
            failureDetails += 'Trainer can open the member registration form! ';
          }
        }
      } else {
        console.log('[RBAC Check Passed] "+ Add Member" button is properly hidden from Trainer.');
        await expect(addBtn).toBeHidden();
      }
    });

    // -----------------------------------------------------------------
    // Step 4: Verify direct access to member creation is blocked
    // -----------------------------------------------------------------
    await test.step('4. Verify direct navigation to /members/new is blocked', async () => {
      await page.goto('/members/new');
      await page.waitForLoadState('domcontentloaded');
      await page.waitForTimeout(1500);

      const currentUrl = page.url();
      const isFormOpen = await membersPage.inputName.first().isVisible({ timeout: 2000 }).catch(() => false);

      if (currentUrl.endsWith('/members/new') && isFormOpen) {
        console.error('[RBAC Violation] Trainer accessed /members/new directly and registration form is open!');
        isRbacFailed = true;
        failureDetails += 'Trainer accessed /members/new directly and registration form is open. ';
      } else {
        console.log('[RBAC Check Passed] Direct navigation to /members/new is properly blocked or redirected.');
      }
    });

    // -----------------------------------------------------------------
    // Step 5: Assert Trainer restriction; if failed, log Jira bug
    // -----------------------------------------------------------------
    await test.step('5. Verify Trainer member creation restriction; otherwise log Jira bug and fail', async () => {
      if (isRbacFailed) {
        // Automatically create a Jira Bug ticket
        const jiraBug = await jiraService.createBug({
          summary: 'RBAC Security Violation: Trainer is able to access Add Member or join a new member on /members',
          description: `Security Vulnerability Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Trainer\n` +
            `Test Case: tct1-memberjoin.spec.js (Trainer Member Join Restriction)\n\n` +
            `RBAC Policy:\n` +
            `Trainers must strictly NOT have permission to create or join new members. The "+ Add Member" button and member registration forms must be completely hidden and inaccessible.\n\n` +
            `Observed Violation:\n${failureDetails}\n\n` +
            `Impact:\n` +
            `Privilege escalation - Trainers can create client/member records without front-desk or management authorization.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          isRbacFailed,
          `RBAC SECURITY FAILURE: Trainer was able to access member creation!\nViolation Details: ${failureDetails}\n${jiraMessage}`
        ).toBe(false);
      } else {
        console.log('[RBAC Check Passed] Trainer is strictly prevented from joining or creating members.');
        expect(isRbacFailed).toBe(false);
      }
    });
  });
});
