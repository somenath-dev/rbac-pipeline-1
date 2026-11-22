// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TCA-STF-001 / tca-staffjoin
 * Role: Admin
 * Type: POSITIVE (Core Administrative Capability)
 * Target Workflow: TC-ADM-001 (Staff profile creation / invitation) executed from Admin end
 *
 * Expected RBAC Policy:
 * Admins MUST be fully authorized and able to navigate to /staff, access the 'Add Staff' form,
 * and successfully invite/create new staff members.
 *
 * Failure / Jira Condition:
 * If the Admin CANNOT create a staff member (route blocked, button missing, form broken,
 * or submission fails), this is a critical functional bug:
 * a Jira ticket is automatically logged under project SCORFIT, and the test fails.
 */
test.describe('Admin End - Core Functionality: Staff Creation & Invitation', () => {
  test('tca-staffjoin: Admin must be able to create a staff member, otherwise fail and create Jira ticket', async ({ adminPage: page }) => {
    let wasStaffCreated = false;
    let failureReason = '';
    let apiResponseStatus = null;

    const timestamp = Date.now().toString().slice(-4);
    const trainerName = `Admin Created Trainer ${timestamp}`;
    const trainerPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

    // Listen to backend staff/user creation requests to capture response status
    page.on('response', (response) => {
      const url = response.url();
      if (url.includes('/staff') || url.includes('/users') || url.includes('/invite')) {
        if (response.request().method() === 'POST') {
          apiResponseStatus = response.status();
        }
      }
    });

    try {
      // -----------------------------------------------------------------
      // Step 1: Admin navigates to /staff workspace
      // -----------------------------------------------------------------
      await test.step('1. Navigate to /staff workspace as Admin', async () => {
        await page.goto('/staff');
        await page.waitForLoadState('domcontentloaded');
        await page.waitForTimeout(2000);

        await expect(page).toHaveURL(/.*\/staff/);
        const headingOrTab = page.locator('h1, h2, h3, [role="tab"], p')
          .filter({ hasText: /staff/i }).first();
        await expect(headingOrTab).toBeVisible({ timeout: 15000 });
      });

      // -----------------------------------------------------------------
      // Step 2: Click 'Add Staff' button
      // -----------------------------------------------------------------
      await test.step('2. Click Add Staff button to open staff creation form', async () => {
        const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff|new staff/i })
          .or(page.locator('button:has-text("Add Staff"), button:has-text("Invite")'));

        await expect(addStaffBtn.first()).toBeVisible({ timeout: 15000 });
        await addStaffBtn.first().click();

        const createDialog = page.getByRole('dialog')
          .or(page.locator('.MuiDialog-root, [role="dialog"]'))
          .filter({ hasText: /create staff|add staff|staff details/i });

        await expect(createDialog.first()).toBeVisible({ timeout: 10000 });
      });

      // -----------------------------------------------------------------
      // Step 3: Fill Staff Details and Select Role: Trainer
      // -----------------------------------------------------------------
      await test.step('3. Fill staff details and select role: Trainer', async () => {
        const createDialog = page.locator('.MuiDialog-root, [role="dialog"]')
          .filter({ hasText: /create staff|add staff|staff details/i }).first();

        // Fill Name
        const nameInput = createDialog.getByLabel(/name/i)
          .or(createDialog.locator('input[name="name"]'))
          .or(createDialog.locator('input[placeholder*="name" i]'));
        await expect(nameInput.first()).toBeVisible({ timeout: 5000 });
        await nameInput.first().fill(trainerName);

        // Fill Phone
        const phoneInput = createDialog.getByLabel(/phone/i)
          .or(createDialog.locator('input[name="phone"]'))
          .or(createDialog.locator('input[type="tel"]'));
        if (await phoneInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
          await phoneInput.first().fill(trainerPhone);
        }

        // Select Role: Trainer
        const roleDropdown = createDialog.getByLabel(/role/i)
          .or(createDialog.locator('[role="combobox"], select, input[name="role"]'))
          .or(createDialog.locator('.MuiSelect-select'));
        await expect(roleDropdown.first()).toBeVisible({ timeout: 5000 });
        await roleDropdown.first().click();
        await page.waitForTimeout(500);

        const trainerOption = page.locator('[role="option"], .MuiMenuItem-root, option')
          .filter({ hasText: /^trainer$/i })
          .or(page.locator('[role="option"]:has-text("Trainer")'));
        await expect(trainerOption.first()).toBeVisible({ timeout: 10000 });
        await trainerOption.first().click();
        await page.waitForTimeout(500);

        // Ensure login invite checkbox is checked if present
        const inviteCheckbox = createDialog.getByLabel(/send a login invite/i)
          .or(createDialog.locator('input[type="checkbox"]'));
        if (await inviteCheckbox.first().isVisible({ timeout: 2000 }).catch(() => false)) {
          if (!(await inviteCheckbox.first().isChecked())) {
            await inviteCheckbox.first().check();
          }
        }
      });

      // -----------------------------------------------------------------
      // Step 4: Submit Staff Profile and Verify Success
      // -----------------------------------------------------------------
      await test.step('4. Submit staff profile and verify invitation dispatched', async () => {
        const createDialog = page.locator('.MuiDialog-root, [role="dialog"]')
          .filter({ hasText: /create staff|add staff|staff details/i }).first();

        const saveBtn = createDialog.getByRole('button', { name: /save|create staff|invite|confirm/i })
          .or(createDialog.locator('button[type="submit"]'));
        await expect(saveBtn.first()).toBeVisible({ timeout: 5000 });
        await saveBtn.first().click();

        // Dialog should be dismissed upon successful submission
        await expect(createDialog).toBeHidden({ timeout: 15000 });

        // Verify either a success toast is displayed or the staff grid is responsive
        const successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
          .filter({ hasText: /created|saved|invited|success|dispatched/i });
        const hasToast = await successToast.first().isVisible({ timeout: 4000 }).catch(() => false);

        const dataGrid = page.locator('.MuiDataGrid-root, table, [role="grid"]');
        const hasGrid = await dataGrid.first().isVisible({ timeout: 5000 }).catch(() => false);

        if (hasToast || hasGrid || (apiResponseStatus && apiResponseStatus < 400)) {
          wasStaffCreated = true;
        } else {
          throw new Error('Staff creation confirmation was not observed after submission.');
        }
      });
    } catch (err) {
      wasStaffCreated = false;
      failureReason = err.message || String(err);
      console.error(`[Admin Staff Creation Failure] ${failureReason}`);
    }

    // -----------------------------------------------------------------
    // Step 5: Assert Admin creation capability; if failed, log Jira bug
    // -----------------------------------------------------------------
    await test.step('5. Verify Admin was able to create staff; otherwise log Jira bug and fail', async () => {
      if (!wasStaffCreated) {
        // Automatically create a Jira Bug ticket
        const jiraBug = await jiraService.createBug({
          summary: 'Admin Functionality Defect: Admin user is unable to create or invite staff on /staff',
          description: `Defect Report:\n\n` +
            `Environment: https://scorefit-dev.web.app\n` +
            `Role: Admin\n` +
            `Test Case: tca-staffjoin.spec.js (Admin Staff Join & Creation Workflow)\n\n` +
            `Failure Reason:\n${failureReason}\n\n` +
            `Expected Behavior:\n` +
            `Admin must be able to open /staff, click Add Staff, fill details, and successfully create/invite new staff members into the roster.`,
          priority: 'High',
        });

        const jiraMessage = jiraBug
          ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
          : 'Could not create Jira ticket automatically (check Jira API token in .env)';

        expect(
          wasStaffCreated,
          `ADMIN CAPABILITY FAILURE: Admin was unable to create staff!\nFailure Details: ${failureReason}\n${jiraMessage}`
        ).toBe(true);
      } else {
        console.log('[Admin Check Passed] Admin successfully created and invited staff member.');
        expect(wasStaffCreated).toBe(true);
      }
    });
  });
});
