// @ts-check
const { test, expect } = require('../../support/auth-fixtures.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Test Case: TC-TRN-STF-001 / tc-memberjoin
 * Role: Trainer
 * Type: NEGATIVE / SECURITY (RBAC Audit)
 * Target Workflow: TC-ADM-001 (Staff profile creation / invitation) executed from Trainer end
 *
 * Expected RBAC Policy:
 * Trainers must NOT have permission to access /staff, view the 'Add Staff' form, or invite staff/members.
 * The test attempts the TC-ADM-001 staff join/invitation flow as Trainer.
 * If the workflow succeeds (passes), it indicates an RBAC authorization bug:
 * a Jira ticket is automatically created in project SCORFIT, and the test fails.
 */
test.describe('Trainer End - RBAC Restriction: Staff / Member Join & Staff Creation', () => {
    test('tc-staffjoin: Trainer attempts staff creation (TC-ADM-001 workflow) — must fail as per RBAC, else create Jira bug', async ({ trainerPage: page }) => {
        let wasActionSuccessful = false;
        let failureDetails = '';
        let apiResponseStatus = null;

        const timestamp = Date.now().toString().slice(-4);
        const candidateName = `Unauthorized Trainer ${timestamp}`;
        const candidatePhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

        // Listen to backend staff/user creation requests to capture response status
        page.on('response', (response) => {
            const url = response.url();
            if (url.includes('/staff') || url.includes('/users') || url.includes('/invite')) {
                if (response.request().method() === 'POST') {
                    apiResponseStatus = response.status();
                }
            }
        });

        // -----------------------------------------------------------------
        // Step 1: Trainer attempts to navigate to /staff
        // -----------------------------------------------------------------
        await test.step('1. Trainer attempts to navigate to /staff workspace', async () => {
            await page.goto('/staff');
            await page.waitForLoadState('domcontentloaded');
            await page.waitForTimeout(2000);
        });

        // -----------------------------------------------------------------
        // Step 2: Check route restriction and look for 'Add Staff' button
        // -----------------------------------------------------------------
        let addStaffBtnVisible = false;
        await test.step('2. Inspect if Trainer can access Staff view or see Add Staff button', async () => {
            const currentUrl = page.url();
            const isRedirectedAway = !currentUrl.includes('/staff') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

            if (isRedirectedAway) {
                console.log(`[RBAC Check] Trainer correctly redirected away from /staff to ${currentUrl}`);
                return;
            }

            // Check if Add Staff / Invite button is exposed to Trainer
            const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff|new staff/i })
                .or(page.locator('button:has-text("Add Staff"), button:has-text("Invite")'));

            addStaffBtnVisible = await addStaffBtn.first().isVisible({ timeout: 5000 }).catch(() => false);

            if (addStaffBtnVisible) {
                console.warn('[RBAC Vulnerability Detected] Add Staff button is VISIBLE to Trainer!');
                await addStaffBtn.first().click();
                await page.waitForTimeout(1000);
            }
        });

        // -----------------------------------------------------------------
        // Step 3: If dialog opened, Trainer attempts to fill and submit staff profile
        // -----------------------------------------------------------------
        await test.step('3. If form accessible, Trainer attempts to submit staff creation form', async () => {
            if (!addStaffBtnVisible) {
                return;
            }

            const createDialog = page.getByRole('dialog')
                .or(page.locator('.MuiDialog-root, [role="dialog"]'))
                .filter({ hasText: /create staff|add staff|staff details/i });

            const isDialogVisible = await createDialog.first().isVisible({ timeout: 4000 }).catch(() => false);

            if (isDialogVisible) {
                // Fill Name
                const nameInput = createDialog.getByLabel(/name/i)
                    .or(createDialog.locator('input[name="name"]'))
                    .or(createDialog.locator('input[placeholder*="name" i]'));
                if (await nameInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await nameInput.first().fill(candidateName);
                }

                // Fill Phone
                const phoneInput = createDialog.getByLabel(/phone/i)
                    .or(createDialog.locator('input[name="phone"]'))
                    .or(createDialog.locator('input[type="tel"]'));
                if (await phoneInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await phoneInput.first().fill(candidatePhone);
                }

                // Role Dropdown
                const roleDropdown = createDialog.getByLabel(/role/i)
                    .or(createDialog.locator('[role="combobox"], select, input[name="role"]'))
                    .or(createDialog.locator('.MuiSelect-select'));
                if (await roleDropdown.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await roleDropdown.first().click();
                    await page.waitForTimeout(500);

                    const trainerOption = page.locator('[role="option"], .MuiMenuItem-root, option')
                        .filter({ hasText: /^trainer$/i });
                    if (await trainerOption.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                        await trainerOption.first().click();
                    }
                }

                // Submit button
                const saveBtn = createDialog.getByRole('button', { name: /save|create staff|invite|confirm/i })
                    .or(createDialog.locator('button[type="submit"]'));

                if (await saveBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await saveBtn.first().click();
                    await page.waitForTimeout(2000);

                    // Check if submission was accepted (dialog closed or HTTP 200/201 or toast success)
                    const isDialogHidden = await createDialog.first().isHidden({ timeout: 5000 }).catch(() => false);
                    const successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
                        .filter({ hasText: /created|saved|invited|success|dispatched/i });
                    const isToastVisible = await successToast.first().isVisible({ timeout: 3000 }).catch(() => false);

                    if ((isDialogHidden && apiResponseStatus !== 403) || isToastVisible || (apiResponseStatus && apiResponseStatus < 400)) {
                        wasActionSuccessful = true;
                        failureDetails = `Trainer was able to access /staff, open staff creation modal, and successfully submit/invite '${candidateName}'. API Response: ${apiResponseStatus || '200 OK'}.`;
                    }
                }
            }
        });

        // -----------------------------------------------------------------
        // Step 4: RBAC Evaluation & Automatic Jira Ticket Creation
        // -----------------------------------------------------------------
        await test.step('4. Enforce RBAC: If Trainer succeeded, log Jira ticket and fail test', async () => {
            if (wasActionSuccessful) {
                console.error(`[RBAC Defect] ${failureDetails}`);

                // Automatically create a Jira Bug ticket
                const jiraBug = await jiraService.createBug({
                    summary: 'RBAC Security Violation: Trainer role can access /staff and create/invite staff profiles',
                    description: `Security Vulnerability Report:\n\n` +
                        `Environment: https://scorefit-dev.web.app\n` +
                        `Role: Trainer\n` +
                        `Test Case: tc-memberjoin.spec.js (TC-ADM-001 flow executed by Trainer)\n\n` +
                        `Observed Behavior:\n${failureDetails}\n\n` +
                        `Expected Behavior:\n` +
                        `Trainers must NOT be authorized to view /staff, see 'Add Staff' button, or dispatch staff invitations. Route must return 403 or redirect to /dashboard.`,
                    priority: 'High',
                });

                const jiraMessage = jiraBug
                    ? `Jira ticket created successfully: ${jiraBug.key} (${jiraBug.url})`
                    : 'Could not create Jira ticket automatically (check Jira API token in .env)';

                // Fail the test as per RBAC requirement
                expect(
                    wasActionSuccessful,
                    `RBAC BUG DETECTED: Trainer role was permitted to create/invite staff members!\n${jiraMessage}`
                ).toBe(false);
            } else {
                // RBAC enforcement passed: Trainer was properly restricted
                console.log('[RBAC Check Passed] Trainer is prohibited from staff creation/invite as expected.');
                expect(wasActionSuccessful).toBe(false);
            }
        });
    });
});
