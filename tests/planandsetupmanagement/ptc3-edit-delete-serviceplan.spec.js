// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Service Plan Edit & Delete Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of ptc2-create-serviceplan.spec.js & ptc1-edit-delete-membershipplan.spec.js
 * and drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /session-plans (modeled by pages/PlansPage.js)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> creates service plan, edits same service plan, verifies edit, deletes same edited service plan, verifies removal
 *   2. Manager (is different for all the branches)   -> creates service plan, edits same service plan, verifies edit, verifies Delete action is hidden
 *   3. Receptionist (is different for all branches)  -> opens /session-plans (read-only), verifies ACTIONS column, Edit, and Delete buttons are hidden
 *   4. Trainer (is different for all the branches)   -> opens /session-plans (read-only), verifies ACTIONS column, Edit, and Delete buttons are hidden
 */

/**
 * Generates initial and updated strictly alphabetic service plan names.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generateServiceNames(branchId, roleLabel) {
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
    initName: `Srv EditInit ${branchPrefix} ${roleLabel} ${suffix}`,
    updatedName: `Srv Edited ${branchPrefix} ${roleLabel} ${suffix}`,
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

test.describe('Service Plan Edit & Delete (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canEditServicePlan && perm.canDeleteServicePlan) {
            test(
              `Edit and delete service plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@session-plans', '@service-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessServicePlans).toBe(true);
                expect(perm.canAddServicePlan).toBe(true);
                expect(perm.canEditServicePlan).toBe(true);
                expect(perm.canDeleteServicePlan).toBe(true);
                expect(perm.editServiceButtonHidden).toBe(false);
                expect(perm.deleteServiceButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/session-plans');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Delete"]');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const { initName, updatedName } = generateServiceNames(branch.id, branchRole.label);

                await test.step(`1. Go to Service Plans (/session-plans) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await plansPage.gotoSession();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/session-plans') {
                    await plansPage.gotoSession();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/session-plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(plansPage.addServiceButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create target service plan "${initName}" for Edit & Delete flow`, async () => {
                  await plansPage.createServicePlan({
                    name: initName,
                    numberOfClasses: 8,
                    validityDays: 30,
                    sessionMinutes: 60,
                    price: 1500,
                    description: 'Initial service plan created for Edit & Delete flow',
                  });

                  await plansPage.clearSessionSearch();
                  await plansPage.searchSession(initName);
                  const createdRow = plansPage.getRow(initName);
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(/8\s*sessions/i);
                  await expect(createdRow).toContainText(/1,?500/);
                  await expect(createdRow).toContainText(/30\s*days/i);
                });

                await test.step(`3. Edit same service plan to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editServicePlan(initName, {
                    name: updatedName,
                    numberOfClasses: 12,
                    validityDays: 60,
                    sessionMinutes: 45,
                    price: 3499,
                    description: 'Edited service plan details via RBAC automation',
                  });

                  await plansPage.clearSessionSearch();
                  await plansPage.searchSession(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(/12\s*sessions/i);
                  await expect(editedRow).toContainText(/3,?499/);
                  await expect(editedRow).toContainText(/60\s*days/i);
                  await expect(editedRow).toContainText(/Active/i);
                  await expect(plansPage.getEditButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                  await expect(plansPage.getDeleteButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                });

                await test.step(`4. Delete edited service plan "${updatedName}" and verify removal`, async () => {
                  await plansPage.deleteServicePlan(updatedName, true);
                  await plansPage.clearSessionSearch();
                  await plansPage.searchSession(updatedName);
                  await expect(plansPage.getRow(updatedName)).toBeHidden({ timeout: 15000 });
                });
              }
            );
          } else if (perm.canEditServicePlan && !perm.canDeleteServicePlan) {
            test(
              `Edit service plan and verify Delete RBAC restriction in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@session-plans', '@service-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessServicePlans).toBe(true);
                expect(perm.canAddServicePlan).toBe(true);
                expect(perm.canEditServicePlan).toBe(true);
                expect(perm.canDeleteServicePlan).toBe(false);
                expect(perm.editServiceButtonHidden).toBe(false);
                expect(perm.deleteServiceButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/session-plans');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const { initName, updatedName } = generateServiceNames(branch.id, branchRole.label);

                await test.step(`1. Go to Service Plans (/session-plans) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await plansPage.gotoSession();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/session-plans') {
                    await plansPage.gotoSession();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/session-plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(plansPage.addServiceButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create target service plan "${initName}" for Edit check`, async () => {
                  await plansPage.createServicePlan({
                    name: initName,
                    numberOfClasses: 6,
                    validityDays: 30,
                    sessionMinutes: 60,
                    price: 1299,
                    description: 'Manager service plan created for edit test',
                  });

                  await plansPage.clearSessionSearch();
                  await plansPage.searchSession(initName);
                  await expect(plansPage.getRow(initName)).toBeVisible({ timeout: 15000 });
                });

                await test.step(`3. Edit same service plan to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editServicePlan(initName, {
                    name: updatedName,
                    numberOfClasses: 10,
                    validityDays: 45,
                    sessionMinutes: 60,
                    price: 2799,
                    description: 'Manager edited service plan details',
                  });

                  await plansPage.clearSessionSearch();
                  await plansPage.searchSession(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(/10\s*sessions/i);
                  await expect(editedRow).toContainText(/2,?799/);
                  await expect(editedRow).toContainText(/45\s*days/i);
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
              `Verify Edit & Delete Service Plan RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@session-plans', '@service-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessServicePlans).toBe(true);
                expect(perm.canEditServicePlan).toBe(false);
                expect(perm.canDeleteServicePlan).toBe(false);
                expect(perm.editServiceButtonHidden).toBe(true);
                expect(perm.deleteServiceButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/session-plans');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Service Plans (/session-plans) as ${branchRole.label} and verify ${branch.name} read-only view`, async () => {
                  await plansPage.gotoSession();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/session-plans') {
                    await plansPage.gotoSession();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/session-plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Verify ACTIONS column, Edit, Delete, and Add Service controls are hidden for ${branchRole.label}`, async () => {
                  await expect(plansPage.addServiceButton.first()).toBeHidden({ timeout: 5000 });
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
