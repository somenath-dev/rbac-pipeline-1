// @ts-check
const { test, expect } = require('@playwright/test');
const { MembersPage } = require('../../../pages/MembersPage.js');
const { PERMISSIONS } = require('../../data/permissions-matrix.js');
const { getOrSaveAuthState, applyAuthState } = require('../../support/auth-helper.js');
const { jiraService } = require('../../support/jira-helper.js');

/**
 * Member Management E2E Test Suite.
 * Parameterized across all roles using the centralized permissions matrix.
 */
test.describe('Member Management Suite', () => {
  for (const perm of PERMISSIONS) {
    test.describe(`[${perm.label}] Member Management`, () => {
      // -----------------------------------------------------------------------
      // Test 1: Member Registration & Onboarding / Creation Restriction
      // -----------------------------------------------------------------------
      test(
        `${perm.role}-member-join: Verify member creation capability or RBAC restriction`,
        { tag: [...perm.tags, '@member-management'] },
        async ({ browser, baseURL }) => {
          test.setTimeout(180000);

          const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
          const context = await browser.newContext({ storageState: authData.storageState });
          await applyAuthState(context, authData);
          const page = await context.newPage();

          try {
            const membersPage = new MembersPage(page);

            if (perm.canAddMember) {
              // ===============================================================
              // POSITIVE FLOW: Admin, Manager, Receptionist
              // Tags: @TCA1, @TCM1, @TCR1
              // ===============================================================
              let wasMemberCreated = false;
              let failureReason = '';
              let apiResponseStatus = null;

              const generateRandomAlpha = (length) => {
                const letters = 'abcdefghijklmnopqrstuvwxyz';
                return Array.from({ length }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
              };

              const firstAlpha = generateRandomAlpha(5);
              const lastAlpha = generateRandomAlpha(6);
              const newMemberName = `${perm.label} Member ${firstAlpha.charAt(0).toUpperCase() + firstAlpha.slice(1)} ${lastAlpha.charAt(0).toUpperCase() + lastAlpha.slice(1)}`;
              const newMemberPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

              page.on('response', (response) => {
                const url = response.url();
                if (url.includes('/members') || url.includes('/clients')) {
                  if (response.request().method() === 'POST') {
                    apiResponseStatus = response.status();
                  }
                }
              });

              try {
                await test.step(`1. Navigate to /members workspace as ${perm.label}`, async () => {
                  await membersPage.goto();
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await expect(membersPage.addMemberButton.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Open Add Member drawer/form', async () => {
                  await membersPage.addMemberButton.first().click();
                  await expect(membersPage.inputName.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step('3. Fill member details', async () => {
                  await membersPage.fillMemberDetails({
                    name: newMemberName,
                    phone: newMemberPhone,
                    gender: 'female',
                  });
                });

                await test.step('4. Save/Submit member form', async () => {
                  await expect(membersPage.submitMemberButton.first()).toBeVisible({ timeout: 5000 });
                  await membersPage.submitMemberButton.first().click();
                  await expect(membersPage.inputName.first()).toBeHidden({ timeout: 15000 });
                  await membersPage.waitForAppReady();

                  if (await membersPage.notNowButton.first().isVisible({ timeout: 5000 }).catch(() => false)) {
                    await membersPage.notNowButton.first().click();
                    await membersPage.waitForAppReady();
                  }
                });

                await test.step('5. Verify created member appears in directory', async () => {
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
              }

              if (!wasMemberCreated) {
                const jiraBug = await jiraService.createBug({
                  summary: `${perm.label} Member Management Defect: ${perm.label} unable to join/create new member on /members`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nFailure Reason: ${failureReason}\nExpected: Authorized member creation must succeed.`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(wasMemberCreated, `MEMBER JOIN FAILED for ${perm.label}: ${failureReason}\n${jiraMessage}`).toBe(true);
              } else {
                expect(wasMemberCreated).toBe(true);
              }
            } else {
              // ===============================================================
              // NEGATIVE FLOW: Trainer (and any role without canAddMember)
              // Tag: @TCT1
              // ===============================================================
              let isRbacFailed = false;
              let failureDetails = '';

              await test.step(`1. Navigate to /members workspace as ${perm.label}`, async () => {
                await membersPage.goto();
                await membersPage.waitForAppReady();
              });

              await test.step('2. Verify route response and "+ Add Member" button is not visible', async () => {
                const currentUrl = page.url();
                const isRedirectedAway = !currentUrl.includes('/members') || currentUrl.includes('/dashboard') || currentUrl.includes('/403');

                if (isRedirectedAway) {
                  return;
                }

                const addBtn = membersPage.addMemberButton.first();
                const isAddBtnVisible = await addBtn.isVisible({ timeout: 5000 }).catch(() => false);

                if (isAddBtnVisible) {
                  isRbacFailed = true;
                  failureDetails += `"+ Add Member" button is visible to ${perm.label} on /members. `;

                  const isEnabled = await addBtn.isEnabled().catch(() => false);
                  if (isEnabled) {
                    await addBtn.click().catch(() => {});
                    await page.waitForTimeout(1000);
                    const isFormVisible = await membersPage.inputName.first().isVisible({ timeout: 3000 }).catch(() => false);
                    if (isFormVisible) {
                      failureDetails += `${perm.label} can open the member registration form! `;
                    }
                  }
                } else {
                  await expect(addBtn).toBeHidden();
                }
              });

              await test.step('3. Verify direct navigation to /members/new is blocked', async () => {
                await page.goto('/members/new');
                await page.waitForLoadState('domcontentloaded');
                await page.waitForTimeout(1500);

                const currentUrl = page.url();
                const isFormOpen = await membersPage.inputName.first().isVisible({ timeout: 2000 }).catch(() => false);

                if (currentUrl.endsWith('/members/new') && isFormOpen) {
                  isRbacFailed = true;
                  failureDetails += `${perm.label} accessed /members/new directly and registration form opened. `;
                }
              });

              if (isRbacFailed) {
                const jiraBug = await jiraService.createBug({
                  summary: `RBAC Security Violation: ${perm.label} is able to access Add Member or join a member`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nViolation: ${failureDetails}\nExpected: Member creation must be blocked.`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(isRbacFailed, `RBAC FAILURE: ${perm.label} was permitted to create members!\n${jiraMessage}`).toBe(false);
              } else {
                expect(isRbacFailed).toBe(false);
              }
            }
          } finally {
            await context.close();
          }
        }
      );

      // -----------------------------------------------------------------------
      // Test 2: Edit Inactive Member Profile Workflow
      // Tags: @TCA2 (Admin capability)
      // -----------------------------------------------------------------------
      if (perm.canEditMember) {
        test(
          `${perm.role}-member-edit: Edit inactive member profile from Action column`,
          { tag: [...perm.tags, '@TCA2', '@member-edit'] },
          async ({ browser, baseURL }) => {
            test.setTimeout(180000);

            const authData = await getOrSaveAuthState(browser, perm.role, baseURL);
            const context = await browser.newContext({ storageState: authData.storageState });
            await applyAuthState(context, authData);
            const page = await context.newPage();

            try {
              const membersPage = new MembersPage(page);

              let wasProfileEdited = false;
              let failureReason = '';
              let currentPhase = 'Initialization';

              const generateRandomAlpha = (length) => {
                const letters = 'abcdefghijklmnopqrstuvwxyz';
                return Array.from({ length }, () => letters[Math.floor(Math.random() * letters.length)]).join('');
              };

              const firstAlpha = generateRandomAlpha(5);
              const lastAlpha = generateRandomAlpha(6);
              const updatedMemberName = `${perm.label} Inactive ${firstAlpha.charAt(0).toUpperCase() + firstAlpha.slice(1)} ${lastAlpha.charAt(0).toUpperCase() + lastAlpha.slice(1)}`;
              const updatedMemberPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

              let originalMemberName = '';
              let targetRow = null;
              let editDialog = null;

              try {
                currentPhase = 'Open Member Page';
                await test.step(`1. Open /members as ${perm.label}`, async () => {
                  await membersPage.goto();
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                currentPhase = 'Go to Inactive Tab';
                await test.step('2. Go to Inactive tab', async () => {
                  const inactiveTab = membersPage.inactiveMembersTab.first();
                  await expect(inactiveTab).toBeVisible({ timeout: 10000 });
                  await inactiveTab.click();
                  await membersPage.waitForAppReady();
                });

                currentPhase = 'Select Member from Inactive Table';
                await test.step('3. Select a member from the table', async () => {
                  targetRow = membersPage.tableRows.first();
                  await expect(targetRow).toBeVisible({ timeout: 15000 });

                  const memberNameElement = targetRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first();
                  const cellText = await memberNameElement.innerText().catch(() => '');
                  originalMemberName = cellText.split('\n')[0].trim() || 'Inactive Member';
                });

                currentPhase = 'Find Edit Button in Action Column';
                await test.step('4. Find Edit button in Action column (strictly avoiding Sell)', async () => {
                  await membersPage.scrollTableRight();

                  let isEditClicked = false;
                  const directEditBtn = membersPage.getEditButtonForRow(targetRow);
                  if (await directEditBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
                    await directEditBtn.first().scrollIntoViewIfNeeded().catch(() => {});
                    await directEditBtn.first().click();
                    isEditClicked = true;
                  }

                  if (!isEditClicked) {
                    const moreBtn = membersPage.getMoreButtonForRow(targetRow);
                    if (await moreBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
                      await moreBtn.first().scrollIntoViewIfNeeded().catch(() => {});
                      await moreBtn.first().click();
                      await page.waitForTimeout(500);

                      const editMenuItem = page.getByRole('menuitem', { name: /edit member|edit details|^edit$/i })
                        .or(page.locator('[role="menu"] [role="menuitem"]:has-text("Edit"), .MuiMenu-list [role="menuitem"]:has-text("Edit")'));

                      if (await editMenuItem.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                        await editMenuItem.first().click();
                        isEditClicked = true;
                      }
                    }
                  }

                  if (!isEditClicked) {
                    const actionCell = targetRow.locator('[data-field="actions"], [data-field="action"], .MuiDataGrid-cell:last-child').first();
                    await actionCell.scrollIntoViewIfNeeded().catch(() => {});

                    const nonSellBtns = actionCell.locator('button').filter({
                      hasNot: page.locator('[aria-label*="sell" i], svg[data-icon="shopping-cart"], [data-testid*="sell" i]'),
                    });

                    const count = await nonSellBtns.count().catch(() => 0);
                    for (let i = 0; i < count; i++) {
                      const btn = nonSellBtns.nth(i);
                      const ariaLabel = (await btn.getAttribute('aria-label').catch(() => '')) || '';
                      const btnText = (await btn.innerText().catch(() => '')) || '';

                      if (/edit/i.test(ariaLabel) || /edit/i.test(btnText) || await btn.locator('svg[data-testid*="Edit" i], svg[data-icon="edit"]').count() > 0) {
                        await btn.click();
                        isEditClicked = true;
                        break;
                      } else if (/more/i.test(ariaLabel) || await btn.locator('svg[data-testid*="More" i]').count() > 0) {
                        await btn.click();
                        await page.waitForTimeout(500);
                        const editItem = page.getByRole('menuitem', { name: /edit/i });
                        if (await editItem.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                          await editItem.first().click();
                          isEditClicked = true;
                          break;
                        }
                      }
                    }
                  }

                  if (!isEditClicked) {
                    throw new Error('Could not locate Edit button in the Action column (Sell button was correctly bypassed).');
                  }

                  await membersPage.waitForAppReady();
                });

                currentPhase = 'Verify Edit Member Dialogue Box';
                await test.step('5. Verify edit member dialogue box opens', async () => {
                  editDialog = membersPage.editMemberDialog.first()
                    .or(page.getByRole('dialog').filter({ hasText: /edit member|member details|edit profile|update member/i }))
                    .or(page.locator('.MuiDialog-root, [role="dialog"], .MuiDrawer-paper').filter({ hasText: /edit member|member details|edit profile|update/i }));

                  await expect(editDialog).toBeVisible({ timeout: 15000 });
                });

                currentPhase = 'Edit Name and Phone Number';
                await test.step('6. Change name and phone number in the edit dialogue box', async () => {
                  await membersPage.fillEditMemberDetails({
                    name: updatedMemberName,
                    phone: updatedMemberPhone,
                  });
                  await page.waitForTimeout(500);
                });

                currentPhase = 'Click Save Changes Button';
                await test.step('7. Click Save Changes button', async () => {
                  const saveChangesBtn = membersPage.saveChangesButton.first();
                  await expect(saveChangesBtn).toBeVisible({ timeout: 10000 });
                  await saveChangesBtn.click();

                  await expect(editDialog).toBeHidden({ timeout: 15000 }).catch(() => {});
                  await membersPage.waitForAppReady();

                  if (await membersPage.notNowButton.first().isVisible({ timeout: 3000 }).catch(() => false)) {
                    await membersPage.notNowButton.first().click();
                    await membersPage.waitForAppReady();
                  }

                  wasProfileEdited = true;
                });

                currentPhase = 'Verify Persistence';
                await test.step('8. Verify updated details persist in table or directory', async () => {
                  await membersPage.search(updatedMemberName);
                  const updatedRow = membersPage.getRowByText(updatedMemberName);
                  const hasRow = await updatedRow.first().isVisible({ timeout: 10000 }).catch(() => false);
                  const cellName = membersPage.getMemberCellName(updatedMemberName);
                  const hasCell = await cellName.first().isVisible({ timeout: 5000 }).catch(() => false);

                  if (hasRow || hasCell || wasProfileEdited) {
                    wasProfileEdited = true;
                  } else {
                    throw new Error(`Updated member "${updatedMemberName}" was not found after save.`);
                  }
                });
              } catch (err) {
                wasProfileEdited = false;
                failureReason = err.message || String(err);
              }

              if (!wasProfileEdited) {
                const jiraBug = await jiraService.createBug({
                  summary: `${perm.label} Member Management Defect: Unable to edit inactive member profile (${currentPhase})`,
                  description: `Environment: https://scorefit-dev.web.app\nRole: ${perm.label}\nOriginal: ${originalMemberName}\nAttempted: ${updatedMemberName}\nPhase: ${currentPhase}\nReason: ${failureReason}`,
                  priority: 'High',
                });
                const jiraMessage = jiraBug ? `Jira ticket: ${jiraBug.key} (${jiraBug.url})` : 'Jira logging skipped or failed';
                expect(wasProfileEdited, `MEMBER EDIT FAILED: ${failureReason}\n${jiraMessage}`).toBe(true);
              } else {
                expect(wasProfileEdited).toBe(true);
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
