// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Membership Plan Edit & Delete Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of ptc-create-membershipplan.spec.js
 * and drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /plans (modeled by pages/PlansPage.js)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> creates plan, edits same plan, verifies edit, deletes same edited plan, verifies removal
 *   2. Manager (is different for all the branches)   -> creates plan, edits same plan, verifies edit, verifies Delete action is hidden
 *   3. Receptionist (is different for all branches)  -> opens /plans (read-only), verifies ACTIONS column, Edit, and Delete buttons are hidden
 *   4. Trainer (is different for all the branches)   -> opens /plans (read-only), verifies ACTIONS column, Edit, and Delete buttons are hidden
 */

/**
 * Generates initial and updated strictly alphabetic membership plan names.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generatePlanNames(branchId, roleLabel) {
  const branchPrefix = branchId === 'main' ? 'Main' : (branchId === 'max-plan' ? 'Max' : 'Basic');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let suffix = '';
  let now = Date.now();
  while (now > 0 && suffix.length < 3) {
    suffix += letters[now % 26];
    now = Math.floor(now / 26);
  }
  for (let k = suffix.length; k < 5; k++) {
    suffix += letters[Math.floor(Math.random() * letters.length)];
  }
  return {
    initName: `Plan EditInit ${branchPrefix} ${roleLabel} ${suffix}`,
    updatedName: `Plan Edited ${branchPrefix} ${roleLabel} ${suffix}`,
  };
}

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
  return { perm, rbac };
}

test.describe('Membership Plan Edit & Delete (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canEditPlan && perm.canDeletePlan) {
            test(
              `Edit and delete membership plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@plans', '@membership-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPlans).toBe(true);
                expect(perm.canAddPlan).toBe(true);
                expect(perm.canEditPlan).toBe(true);
                expect(perm.canDeletePlan).toBe(true);
                expect(perm.editPlanButtonHidden).toBe(false);
                expect(perm.deletePlanHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/plans');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Delete"]');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const { initName, updatedName } = generatePlanNames(branch.id, branchRole.label);

                await test.step(`1. Go to Plans (/plans) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await plansPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/plans') {
                    await plansPage.goto();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(plansPage.addPlanButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create target membership plan "${initName}" for Edit & Delete flow`, async () => {
                  await plansPage.createMembershipPlan({
                    name: initName,
                    duration: 30,
                    price: 1999,
                    tags: ['rbac', 'init'],
                    isActive: true,
                  });

                  await plansPage.clearSearch();
                  await plansPage.searchMembership(initName);
                  const createdRow = plansPage.getRow(initName);
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(/30\s*days/i);
                  await expect(createdRow).toContainText(/1,?999/);
                });

                await test.step(`3. Edit same membership plan to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editPlan(initName, {
                    name: updatedName,
                    duration: 60,
                    price: 3999,
                    isActive: true,
                  });

                  await plansPage.clearSearch();
                  await plansPage.searchMembership(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(/60\s*days/i);
                  await expect(editedRow).toContainText(/3,?999/);
                  await expect(editedRow).toContainText(/Active/i);
                  await expect(plansPage.getEditButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                  await expect(plansPage.getDeleteButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                });

                await test.step(`4. Delete edited membership plan "${updatedName}" and verify removal`, async () => {
                  await plansPage.deletePlan(updatedName, true);
                  await plansPage.clearSearch();
                  await plansPage.searchMembership(updatedName);
                  await expect(plansPage.getRow(updatedName)).toBeHidden({ timeout: 15000 });
                });
              }
            );
          } else if (perm.canEditPlan && !perm.canDeletePlan) {
            test(
              `Edit membership plan and verify Delete RBAC restriction in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@plans', '@membership-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPlans).toBe(true);
                expect(perm.canAddPlan).toBe(true);
                expect(perm.canEditPlan).toBe(true);
                expect(perm.canDeletePlan).toBe(false);
                expect(perm.editPlanButtonHidden).toBe(false);
                expect(perm.deletePlanHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/plans');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const { initName, updatedName } = generatePlanNames(branch.id, branchRole.label);

                await test.step(`1. Go to Plans (/plans) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await plansPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/plans') {
                    await plansPage.goto();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(plansPage.addPlanButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create target membership plan "${initName}" for Edit check`, async () => {
                  await plansPage.createMembershipPlan({
                    name: initName,
                    duration: 30,
                    price: 1499,
                    tags: ['rbac', 'manager'],
                    isActive: true,
                  });

                  await plansPage.clearSearch();
                  await plansPage.searchMembership(initName);
                  await expect(plansPage.getRow(initName)).toBeVisible({ timeout: 15000 });
                });

                await test.step(`3. Edit same membership plan to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editPlan(initName, {
                    name: updatedName,
                    duration: 45,
                    price: 2999,
                    isActive: true,
                  });

                  await plansPage.clearSearch();
                  await plansPage.searchMembership(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(/45\s*days/i);
                  await expect(editedRow).toContainText(/2,?999/);
                  await expect(editedRow).toContainText(/Active/i);
                });

                await test.step(`4. Verify Delete action is hidden for ${branchRole.label} in ${branch.name}`, async () => {
                  await expect(plansPage.getEditButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                  await expect(plansPage.getDeleteButtonForRow(updatedName).first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.deleteButtons.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          } else {
            test(
              `Verify Edit & Delete Membership Plan RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@plans', '@membership-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPlans).toBe(true);
                expect(perm.canEditPlan).toBe(false);
                expect(perm.canDeletePlan).toBe(false);
                expect(perm.editPlanButtonHidden).toBe(true);
                expect(perm.deletePlanHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/plans');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Plans (/plans) as ${branchRole.label} and verify ${branch.name} read-only view`, async () => {
                  await plansPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/plans') {
                    await plansPage.goto();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Verify ACTIONS column, Edit, Delete, and Add Plan controls are hidden for ${branchRole.label}`, async () => {
                  await expect(plansPage.addPlanButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.colHeaderActions).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.editButtons.first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.deleteButtons.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
