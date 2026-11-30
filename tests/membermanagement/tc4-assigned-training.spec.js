// @ts-check
const { test, expect } = require('@playwright/test');
const { MembersPage } = require('../../pages/MembersPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Member Assigned Training Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of tc3-delete-same-member.spec.js and drives
 * role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)         -> opens active member dialog, scrolls tab list to Trainings, assigns 1 card each from Workouts, Yoga, Cardio & Diet
 *   2. Manager (is different for all the branches)      -> same Assigned Training flow (canAccessTraining: true)
 *   3. Receptionist (is different for all the branches) -> verifies Trainings tab restriction (canAccessTraining: false)
 *   4. Trainer (is different for all the branches)      -> same Assigned Training flow (canAccessTraining: true)
 */

const TRAINING_CATEGORIES = /** @type {const} */ (['Workouts', 'Yoga', 'Cardio', 'Diet']);

/**
 * Resolves the RBAC policy for a role from permissions-matrix.js and rbac-matrix.js.
 * @param {string} roleKey
 */
function getRolePolicy(roleKey) {
  const perm = PERMISSIONS.find((p) => p.role === roleKey);
  const rbac = RBAC_MATRIX[roleKey];
  if (!perm || !rbac) {
    throw new Error(`Missing RBAC matrix configuration for role: ${roleKey}`);
  }
  expect(rbac.allowedRoutes).toContain('/members');
  return { perm, rbac };
}

/**
 * Filters the Members directory to the Active tab, locates an active member
 * (reusing preferredMemberName across roles in the same branch when present),
 * and opens the Member Profile dialog/drawer.
 *
 * @param {import('@playwright/test').Page} page
 * @param {MembersPage} membersPage
 * @param {string} preferredMemberName
 */
async function openActiveMemberProfileDialog(page, membersPage, preferredMemberName) {
  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });

  await expect(membersPage.activeMembersTab.first()).toBeVisible({ timeout: 10000 });
  await membersPage.activeMembersTab.first().click({ timeout: 5000 });
  await membersPage.waitForAppReady();
  await page.waitForTimeout(800);

  let targetRow = preferredMemberName
    ? membersPage.getRowByText(preferredMemberName).first()
    : membersPage.tableRows.first();

  if (!(await targetRow.isVisible({ timeout: 4000 }).catch(() => false))) {
    targetRow = membersPage.tableRows.first();
  }

  await expect(targetRow, 'Expected at least one active member row in Active table').toBeVisible({ timeout: 15000 });

  const nameCell = targetRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first();
  const rawName = (await nameCell.innerText().catch(() => '')) || '';
  const memberName = rawName.split('\n')[0].trim();

  const drawer = await membersPage.openMemberProfile(targetRow);
  await expect(drawer).toBeVisible({ timeout: 10000 });

  return { memberName, drawer };
}

test.describe('Member Assigned Training', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      // Reuse the same active member across sequential roles within the same branch
      let sharedActiveMemberName = '';

      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canAccessTraining) {
            test(
              `Assign training (Workouts, Yoga, Cardio, Diet) to active member in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@assigned-training', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessTraining).toBe(true);
                expect(rbac.allowedRoutes).toContain('/training');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Members module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Go to Active table, select an active member and open profile dialog', async () => {
                  const resolved = await openActiveMemberProfileDialog(
                    page,
                    membersPage,
                    sharedActiveMemberName
                  );
                  if (resolved.memberName) {
                    sharedActiveMemberName = resolved.memberName;
                  }
                });

                await test.step('3. Scroll scrollable tab list and open Trainings tab', async () => {
                  await membersPage.openTrainingsTab();
                });

                await test.step('4. Assign one training card from Workouts, Yoga, Cardio, and Diet', async () => {
                  for (const category of TRAINING_CATEGORIES) {
                    await test.step(`Assign one item from "${category}" segmented control`, async () => {
                      const assigned = await membersPage.assignFirstTrainingInCategory(category);
                      expect(assigned.planName.length).toBeGreaterThan(0);
                    });
                  }
                });
              }
            );
          } else {
            test(
              `Verify Assigned Training restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@assigned-training', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(60000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessTraining).toBe(false);
                expect(rbac.allowedRoutes).not.toContain('/training');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Members module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Go to Active table, select an active member and open profile dialog', async () => {
                  const resolved = await openActiveMemberProfileDialog(
                    page,
                    membersPage,
                    sharedActiveMemberName
                  );
                  if (resolved.memberName) {
                    sharedActiveMemberName = resolved.memberName;
                  }
                });

                await test.step(`3. Scroll scrollable tab list and verify Trainings tab is restricted for ${branchRole.label}`, async () => {
                  await membersPage.scrollDrawerTabListRight();

                  const tab = membersPage.trainingsTab.first();
                  const isVisible = await tab.isVisible({ timeout: 3000 }).catch(() => false);
                  if (isVisible) {
                    await expect(
                      tab,
                      `Trainings tab must be disabled for ${branchRole.label} in ${branch.name}`
                    ).toBeDisabled({ timeout: 5000 });
                  } else {
                    expect(isVisible).toBe(false);
                  }
                });
              }
            );
          }
        });
      }
    });
  }
});
