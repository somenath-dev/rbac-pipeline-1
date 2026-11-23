// @ts-check
const { test, expect } = require('@playwright/test');
const { StaffPage } = require('../../../pages/StaffPage.js');
const { PERMISSIONS } = require('../../data/permissions-matrix.js');
const { getOrSaveAuthState, applyAuthState } = require('../../support/auth-helper.js');
const { jiraService } = require('../../support/jira-helper.js');
const path = require('path');
const fs = require('fs');

/**
 * Staff Management E2E Test Suite.
 * Parameterized across all roles using the centralized permissions matrix.
 */
test.describe('Staff Management Suite', () => {
  for (const perm of PERMISSIONS) {
    test.describe(`[${perm.label}] Staff Management`, () => {
      // -----------------------------------------------------------------------
      // Test 1: Staff Creation / Invitation Workflow & RBAC Restriction
      // -----------------------------------------------------------------------
      test(
        `${perm.role}-staff-join: Verify staff creation capability or RBAC restriction`,
        { tag: [...perm.tags, '@staff-management'] },
        async ({ browser, baseURL }) => {
          test.setTimeout(180000);

          const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
          const context = await browser.newContext({ storageState: authData.storageState });
          await applyAuthState(context, authData);
          const page = await context.newPage();

          try {
            const staffPage = new StaffPage(page);

            if (perm.canCreateStaff) {
              // ===============================================================
              // POSITIVE FLOW: Admin
              // Tag: @TCA-STF
              // ===============================================================
              let wasStaffCreated = false;
              let failureReason = '';
              let apiResponseStatus = null;

              const timestamp = Date.now().toString().slice(-4);
              const candidateName = `Admin Staff ${timestamp}`;
              const candidatePhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

              page.on('response', (response) => {
                const url = response.url();
                if (url.includes('/staff') || url.includes('/users') || url.includes('/invite')) {
                  if (response.request().method() === 'POST') {
                    apiResponseStatus = response.status();
                  }
                }
              });

              try {
                await test.step(`1. Navigate to /staff as ${perm.label}`, async () => {
                  await staffPage.goto();
                  await expect(page).toHaveURL(/.*\/staff/);
                  await expect(staffPage.addStaffButton.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Open staff invite form', async () => {
                  await staffPage.addStaffButton.first().click();
                  await expect(staffPage.inputName.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step('3. Fill staff details and submit', async () => {
                  await staffPage.fillStaffDetails({
                    name: candidateName,
                    phone: candidatePhone,
                    role: 'trainer',
                  });
                  await staffPage.submitStaffForm();
                  await expect(staffPage.inputName.first()).toBeHidden({ timeout: 15000 });
                  await staffPage.waitForAppReady();
                });

                await test.step('4. Verify created staff in directory', async () => {
                  await staffPage.search(candidateName);
                  const staffRow = staffPage.getRow(candidateName);
                  const hasRow = await staffRow.first().isVisible({ timeout: 15000 }).catch(() => false);

                  if (hasRow || (apiResponseStatus && apiResponseStatus < 400)) {
                    wasStaffCreated = true;
                  } else {
                    throw new Error(`Staff "${candidateName}" was not found after creation.`);
                  }
                });
              } catch (err) {
                wasStaffCreated = false;
                failureReason = err.message || String(err);
              }

              if (!wasStaffCreated) {
                const jiraBug = await jiraService.createBug({
                  summary: `${perm.label} Staff Management Defect: Unable to invite/create staff on /staff`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nReason: ${failureReason}\nExpected: Admin must be able to invite staff.`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(wasStaffCreated, `STAFF CREATION FAILED for ${perm.label}: ${failureReason}\n${jiraMessage}`).toBe(true);
              } else {
                expect(wasStaffCreated).toBe(true);
              }
            } else {
              // ===============================================================
              // NEGATIVE FLOW: Manager, Receptionist, Trainer
              // Tags: @TCM-STF, @TCR-STF, @TCT-STF
              // ===============================================================
              let wasActionSuccessful = false;
              let failureDetails = '';
              let apiResponseStatus = null;

              const timestamp = Date.now().toString().slice(-4);
              const candidateName = `Unauthorized Staff ${timestamp}`;
              const candidatePhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

              page.on('response', (response) => {
                const url = response.url();
                if (url.includes('/staff') || url.includes('/users') || url.includes('/invite')) {
                  if (response.request().method() === 'POST') {
                    apiResponseStatus = response.status();
                  }
                }
              });

              await test.step(`1. ${perm.label} attempts to navigate to /staff`, async () => {
                await page.goto('/staff');
                await page.waitForLoadState('domcontentloaded');
                await page.waitForTimeout(2000);
              });

              let addStaffBtnVisible = false;
              await test.step('2. Inspect if redirected or Add Staff button is visible', async () => {
                const currentUrl = page.url();
                const isRedirectedAway = !currentUrl.includes('/staff') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

                if (isRedirectedAway) {
                  return;
                }

                const addStaffBtn = page.getByRole('button', { name: /add staff|invite staff|new staff/i })
                  .or(page.locator('button:has-text("Add Staff"), button:has-text("Invite")'));

                addStaffBtnVisible = await addStaffBtn.first().isVisible({ timeout: 5000 }).catch(() => false);

                if (addStaffBtnVisible) {
                  failureDetails += `Add Staff button is VISIBLE to ${perm.label}! `;
                  await addStaffBtn.first().click();
                  await page.waitForTimeout(1000);
                }
              });

              await test.step('3. If form accessible, attempt staff submission', async () => {
                if (!addStaffBtnVisible) return;

                const createDialog = page.getByRole('dialog')
                  .or(page.locator('.MuiDialog-root, [role="dialog"]'))
                  .filter({ hasText: /create staff|add staff|staff details/i });

                const isDialogVisible = await createDialog.first().isVisible({ timeout: 4000 }).catch(() => false);

                if (isDialogVisible) {
                  const nameInput = createDialog.getByLabel(/name/i)
                    .or(createDialog.locator('input[name="name"]'))
                    .or(createDialog.locator('input[placeholder*="name" i]'));
                  if (await nameInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await nameInput.first().fill(candidateName);
                  }

                  const phoneInput = createDialog.getByLabel(/phone/i)
                    .or(createDialog.locator('input[name="phone"]'))
                    .or(createDialog.locator('input[type="tel"]'));
                  if (await phoneInput.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await phoneInput.first().fill(candidatePhone);
                  }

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

                  const saveBtn = createDialog.getByRole('button', { name: /save|create staff|invite|confirm/i })
                    .or(createDialog.locator('button[type="submit"]'));

                  if (await saveBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await saveBtn.first().click();
                    await page.waitForTimeout(2000);

                    const isDialogHidden = await createDialog.first().isHidden({ timeout: 5000 }).catch(() => false);
                    const successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
                      .filter({ hasText: /created|saved|invited|success|dispatched/i });
                    const isToastVisible = await successToast.first().isVisible({ timeout: 3000 }).catch(() => false);

                    if ((isDialogHidden && apiResponseStatus !== 403) || isToastVisible || (apiResponseStatus && apiResponseStatus < 400)) {
                      wasActionSuccessful = true;
                      failureDetails += `${perm.label} was able to submit/invite '${candidateName}'. API Response: ${apiResponseStatus || '200 OK'}.`;
                    }
                  }
                }
              });

              if (wasActionSuccessful) {
                const jiraBug = await jiraService.createBug({
                  summary: `RBAC Security Violation: ${perm.label} role can access /staff and create/invite staff profiles`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nViolation: ${failureDetails}\nExpected: Staff creation must be blocked for ${perm.label}.`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(wasActionSuccessful, `RBAC FAILURE: ${perm.label} was permitted to create staff!\n${jiraMessage}`).toBe(false);
              } else {
                expect(wasActionSuccessful).toBe(false);
              }
            }
          } finally {
            await context.close();
          }
        }
      );

      // -----------------------------------------------------------------------
      // Test 2: Staff Edit & Delete Permissions
      // -----------------------------------------------------------------------
      if (perm.canEditStaff && perm.canDeleteStaff) {
        test(
          `${perm.role}-staff-full-lifecycle: Admin edits, screenshots, saves, and deletes staff member`,
          { tag: [...perm.tags, '@TCA-FULL', '@staff-lifecycle'] },
          async ({ browser, baseURL }) => {
            test.setTimeout(180000);

            const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
            const context = await browser.newContext({ storageState: authData.storageState });
            await applyAuthState(context, authData);
            const page = await context.newPage();

            try {
              const staffPage = new StaffPage(page);
              const timestamp = Date.now().toString().slice(-4);

              let currentPhase = 'Initialization';
              let failureReason = '';
              let isFullyCompleted = false;

              let targetStaffName = '';
              let updatedStaffName = '';
              let screenshotFile = '';

              try {
                currentPhase = 'Navigate to /staff';
                await test.step(`1. Navigate to /staff as ${perm.label}`, async () => {
                  await staffPage.goto();
                  await expect(page).toHaveURL(/.*\/staff/);
                  await expect(staffPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(staffPage.tableRows.first()).toBeVisible({ timeout: 15000 });
                });

                currentPhase = 'Open Edit Staff';
                const firstRow = staffPage.tableRows.first();

                await test.step('2. Locate first staff row and click Edit button', async () => {
                  const cellText = await firstRow.locator('.MuiDataGrid-cell').first().innerText().catch(() => '');
                  targetStaffName = cellText.split('\n')[0].trim() || 'Staff';
                  updatedStaffName = `${targetStaffName.replace(/\s+Updated.*$/, '')} Updated ${timestamp}`;

                  const editBtn = staffPage.getEditButtonForRow(firstRow);
                  await expect(editBtn.first()).toBeVisible({ timeout: 10000 });
                  await editBtn.first().click();
                  await expect(staffPage.staffDialog.first()).toBeVisible({ timeout: 10000 });
                });

                currentPhase = 'Edit Staff & Capture Screenshot';
                await test.step('3. Edit staff details and capture screenshot', async () => {
                  await staffPage.fillStaffDetails({ name: updatedStaffName });
                  await page.waitForTimeout(500);

                  const screenshotsDir = path.resolve(process.cwd(), 'test-results', 'screenshots');
                  if (!fs.existsSync(screenshotsDir)) {
                    fs.mkdirSync(screenshotsDir, { recursive: true });
                  }

                  screenshotFile = path.join(screenshotsDir, `edit-staff-${timestamp}.png`);
                  await page.screenshot({ path: screenshotFile, fullPage: true });
                });

                currentPhase = 'Save Edited Staff';
                await test.step('4. Save edited staff details and verify update in table', async () => {
                  await staffPage.submitStaffForm();
                  const updatedRow = staffPage.getRow(updatedStaffName).first();
                  await expect(updatedRow).toBeVisible({ timeout: 15000 });
                });

                currentPhase = 'Delete Staff';
                await test.step('5. Delete staff member via confirmation dialog', async () => {
                  const currentRow = staffPage.getRow(updatedStaffName).first();
                  await expect(currentRow).toBeVisible({ timeout: 10000 });

                  const moreBtn = staffPage.getMoreButtonForRow(currentRow);
                  await expect(moreBtn.first()).toBeVisible({ timeout: 10000 });
                  await moreBtn.first().click();

                  await expect(staffPage.popoverMenu.first()).toBeVisible({ timeout: 5000 });
                  await expect(staffPage.menuItemDelete.first()).toBeVisible({ timeout: 5000 });
                  await staffPage.menuItemDelete.first().click();

                  await expect(staffPage.deleteConfirmDialog.first()).toBeVisible({ timeout: 10000 });
                  await staffPage.confirmDeleteButton.first().click();
                  await expect(staffPage.deleteConfirmDialog.first()).toBeHidden({ timeout: 15000 });

                  await page.waitForTimeout(2000);
                  const deletedRow = staffPage.getRow(updatedStaffName);
                  await expect(deletedRow).toBeHidden({ timeout: 10000 });

                  isFullyCompleted = true;
                });
              } catch (err) {
                isFullyCompleted = false;
                failureReason = `Phase: ${currentPhase} — Error: ${err.message || String(err)}`;
              }

              if (!isFullyCompleted) {
                const jiraBug = await jiraService.createBug({
                  summary: `${perm.label} Staff Management Defect: Admin unable to complete staff lifecycle at ${currentPhase}`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nPhase: ${currentPhase}\nReason: ${failureReason}`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(isFullyCompleted, `STAFF FULL PERMISSION FAILED: ${failureReason}\n${jiraMessage}`).toBe(true);
              } else {
                expect(isFullyCompleted).toBe(true);
              }
            } finally {
              await context.close();
            }
          }
        );
      } else {
        // Negative assertion: non-admins must NOT see Edit or Delete buttons on staff
        test(
          `${perm.role}-staff-manage-restriction: Edit and Delete buttons should not be visible`,
          { tag: [...perm.tags, '@staff-manage-restriction'] },
          async ({ browser, baseURL }) => {
            test.setTimeout(180000);

            const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
            const context = await browser.newContext({ storageState: authData.storageState });
            await applyAuthState(context, authData);
            const page = await context.newPage();

            try {
              const staffPage = new StaffPage(page);
              let isRbacFailed = false;
              let failureDetails = '';

              await test.step(`1. ${perm.label} attempts to navigate to /staff`, async () => {
                await page.goto('/staff');
                await page.waitForLoadState('domcontentloaded');
                await page.waitForTimeout(2000);
              });

              let isTableAccessible = false;
              await test.step('2. Check if redirected or if staff table rendered', async () => {
                const currentUrl = page.url();
                const isRedirectedAway = !currentUrl.includes('/staff') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

                if (isRedirectedAway) {
                  return;
                }

                const isGridVisible = await staffPage.dataGrid.first().isVisible({ timeout: 5000 }).catch(() => false);
                const rowCount = await staffPage.tableRows.count().catch(() => 0);
                if (isGridVisible && rowCount > 0) {
                  isTableAccessible = true;
                }
              });

              await test.step('3. Verify Edit and Delete buttons are not visible', async () => {
                if (!isTableAccessible) return;

                const firstRow = staffPage.tableRows.first();
                const editBtn = staffPage.getEditButtonForRow(firstRow);
                const isEditVisible = await editBtn.first().isVisible({ timeout: 3000 }).catch(() => false);

                if (isEditVisible) {
                  isRbacFailed = true;
                  failureDetails += `Edit button is visible to ${perm.label} in staff table. `;
                } else {
                  await expect(editBtn.first()).toBeHidden();
                }

                const directDeleteBtn = staffPage.getDeleteButtonForRow(firstRow);
                const isDirectDeleteVisible = await directDeleteBtn.first().isVisible({ timeout: 2000 }).catch(() => false);

                const moreBtn = staffPage.getMoreButtonForRow(firstRow);
                let isMoreDeleteVisible = false;

                if (await moreBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
                  await moreBtn.first().click();
                  await page.waitForTimeout(500);
                  isMoreDeleteVisible = await staffPage.menuItemDelete.first().isVisible({ timeout: 2000 }).catch(() => false);
                  await page.keyboard.press('Escape').catch(() => {});
                }

                if (isDirectDeleteVisible || isMoreDeleteVisible) {
                  isRbacFailed = true;
                  failureDetails += `Delete button is visible to ${perm.label} in staff table. `;
                } else {
                  await expect(directDeleteBtn.first()).toBeHidden();
                }
              });

              if (isRbacFailed) {
                const jiraBug = await jiraService.createBug({
                  summary: `RBAC Failure: Edit and/or Delete staff button is visible from ${perm.label} end`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nViolation: ${failureDetails}`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(isRbacFailed, `RBAC FAILURE for ${perm.label}: ${failureDetails}\n${jiraMessage}`).toBe(false);
              } else {
                expect(isRbacFailed).toBe(false);
              }
            } finally {
              await context.close();
            }
          }
        );
      }
    });
  }
});
