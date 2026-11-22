// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { MembersPage } = require('../../../pages/MembersPage.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TCR1-MEM-001 / tcr1-memberjoin
 * Role: Receptionist
 * Type: POSITIVE (Front-Desk Operational Capability)
 * Target Workflow: Member Registration & Onboarding executed from Receptionist end
 *
 * Expected RBAC Policy:
 * Receptionists MUST have full authority to navigate to /members, open the 'Add Member' form,
 * enter member details, and successfully create and save the new member into the system.
 *
 * Failure / Jira Condition:
 * If the Receptionist CANNOT join/create a member (route blocked, Add Member button missing,
 * form submission fails, or member is not saved), this is a critical functional bug:
 * a Jira ticket is automatically logged under project SCORFIT, and the test fails.
 */
test.describe('Receptionist End - Member Management: Join New Member', () => {
  test('tcr1-memberjoin: Receptionist must be able to join and save a new member, otherwise fail and create Jira ticket', async ({ receptionistPage: page }) => {
    const membersPage = new MembersPage(page);

    let wasMemberCreated = false;
    let failureReason = '';
    let apiResponseStatus = null;

    // Generate purely alphabetical member name (string format only, no digits/numeric characters)
    const generateRandomAlpha = (length) => {
      const letters = 'abcdefghijklmnopqrstuvwxyz';
      return Array.from({ length }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
    };

    const firstAlpha = generateRandomAlpha(5);
    const lastAlpha = generateRandomAlpha(6);
    const newMemberName = `Receptionist Member ${firstAlpha.charAt(0).toUpperCase() + firstAlpha.slice(1)} ${lastAlpha.charAt(0).toUpperCase() + lastAlpha.slice(1)}`;
    const newMemberPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Listen to backend member/client creation requests to capture response status
    page.on('response', (response) => {
      const url = response.url();
      if (url.includes('/members') || url.includes('/clients')) {
        if (response.request().method() === 'POST') {
          apiResponseStatus = response.status();
        }
      }
    });

    try {
      // -----------------------------------------------------------------
      // Step 1: Receptionist navigates to /members workspace
      // -----------------------------------------------------------------
      await test.step('1. Navigate to /members workspace as Receptionist', async () => {
        await membersPage.goto();
        await membersPage.waitForAppReady();

        await expect(page).toHaveURL(/.*\/members/);
        await expect(membersPage.addMemberButton.first()).toBeVisible({ timeout: 15000 });
      });

      // -----------------------------------------------------------------
      // Step 2: Open 'Add Member' form
      // -----------------------------------------------------------------
      await test.step('2. Click Add Member button to open registration drawer/form', async () => {
        await membersPage.addMemberButton.first().click();

        // Verify the member creation form input is visible
        await expect(membersPage.inputName.first()).toBeVisible({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Step 3: Fill Member Details
      // -----------------------------------------------------------------
      await test.step('3. Fill member details (name, phone, gender)', async () => {
        await membersPage.fillMemberDetails({
          name: newMemberName,
          phone: newMemberPhone,
          gender: 'female',
        });
      });

      // -----------------------------------------------------------------
      // Step 4: Save / Submit Member Form
      // -----------------------------------------------------------------
      await test.step('4. Save/Submit member form and verify dialog closure', async () => {
        await expect(membersPage.submitMemberButton.first()).toBeVisible({ timeout: 5000 });
        await membersPage.submitMemberButton.first().click();

        // Form should close upon successful member creation
        await expect(membersPage.inputName.first()).toBeHidden({ timeout: 15000 });
        await membersPage.waitForAppReady();

        // Dismiss upsell modal ("Not now") if it appears after creation
        if (await membersPage.notNowButton.first().isVisible({ timeout: 5000 }).catch(() => false)) {
          await membersPage.notNowButton.first().click();
          await membersPage.waitForAppReady();
        }
      });

      // -----------------------------------------------------------------
      // Step 5: Verify New Member in Member List
      // -----------------------------------------------------------------
      await test.step('5. Verify created member appears in the members table', async () => {
        await membersPage.search(newMemberName);

        const memberRow = membersPage.getRowByText(newMemberName);
        await expect(memberRow.first()).toBeVisible({ timeout: 15000 });

        const memberCellName = membersPage.getMemberCellName(newMemberName);
        const hasCell = await memberCellName.first().isVisible({ timeout: 5000 }).catch(() => false);
        const hasRow = await memberRow.first().isVisible({ timeout: 5000 }).catch(() => false);

        if (hasRow || hasCell || (apiResponseStatus && apiResponseStatus < 400)) {
          wasMemberCreated = true;
        } else {
          throw new Error(`Member "${newMemberName}" was not found in the members table after creation.`);
        }
      });
    } catch (err) {
      wasMemberCreated = false;
      failureReason = err.message || String(err);
      console.error(`[Receptionist Member Creation Failure] ${failureReason}`);
    }

    // -----------------------------------------------------------------
    // Step 6: Assert Receptionist capability; if failed, log Jira bug
    // -----------------------------------------------------------------
    await test.step('6. Verify Receptionist was able to join member; otherwise log Jira bug and fail', async () => {
      if (!wasMemberCreated) {
        // Automatically create a Jira Bug ticket
        const jiraBug = await jiraService.createBug({
          summary: 'Receptionist Member Management Defect: Receptionist unable to join/create new member on /members',
          description: `Defect Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Receptionist\n` +
            `Test Case: tcr1-memberjoin.spec.js (Receptionist Member Join & Creation Workflow)\n\n` +
            `Failure Reason:\n${failureReason}\n\n` +
            `Expected Behavior:\n` +
            `Receptionist must be able to navigate to /members, click '+ Add Member', fill details, and successfully save the new member into the member directory.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          wasMemberCreated,
          `RECEPTIONIST CAPABILITY FAILURE: Receptionist was unable to join/create a new member!\nFailure Details: ${failureReason}\n${jiraMessage}`
        ).toBe(true);
      } else {
        console.log(`[Receptionist Check Passed] Receptionist successfully joined and saved member: "${newMemberName}".`);
        expect(wasMemberCreated).toBe(true);
      }
    });
  });
});
