// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Facility Plan Edit & Delete Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of ptc4-create-facilityplan.spec.js, ptc1-edit-delete-membershipplan.spec.js,
 * and ptc3-edit-delete-serviceplan.spec.js, driven by permissions-matrix.js & rbac-matrix.js.
 *
 * Route: /facility-plans (delegated cleanly via PlansPage -> FacilitiesPage POM)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> creates facility plan, edits same plan, verifies edit, deletes same edited plan, verifies removal
 *   2. Manager (is different for all the branches)   -> creates facility plan, edits same plan, verifies edit, verifies Delete action is hidden
 *   3. Receptionist (is different for all branches)  -> opens /facility-plans (read-only), verifies ACTIONS column, Edit, and Delete buttons are hidden
 *   4. Trainer (is different for all the branches)   -> verifies Facility plans card is hidden and direct /facility-plans route is blocked (/unauthorized)
 */

/**
 * Generates initial and updated strictly alphabetic facility plan names.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generateFacilityPlanNames(branchId, roleLabel) {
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
    initName: `Fac EditInit ${branchPrefix} ${roleLabel} ${suffix}`,
    updatedName: `Fac Edited ${branchPrefix} ${roleLabel} ${suffix}`,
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

test.describe('Facility Plan Edit & Delete (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canEditFacilityPlan && perm.canDeleteFacilityPlan) {
            test(
              `Edit and delete facility plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@facility-plans', '@facility-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
                expect(perm.canAddFacilityPlan).toBe(true);
                expect(perm.canEditFacilityPlan).toBe(true);
                expect(perm.canDeleteFacilityPlan).toBe(true);
                expect(perm.editFacilityPlanButtonHidden).toBe(false);
                expect(perm.deleteFacilityPlanButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/facility-plans');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Delete"]');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const { initName, updatedName } = generateFacilityPlanNames(branch.id, branchRole.label);

                await test.step(`1. Go to Facility Plans (/facility-plans) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await plansPage.gotoFacilityPlans();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/facility-plans') {
                    await plansPage.gotoFacilityPlans();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/facility-plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(plansPage.addFacilityPlanButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create target facility plan "${initName}" for Edit & Delete flow`, async () => {
                  await plansPage.createFacilityPlan({
                    name: initName,
                    facilityType: 'Custom',
                    totalUnits: 6,
                    validityDays: 30,
                    price: 1200,
                    depositAmount: 100,
                    membershipRequirement: /^Required$/i,
                    accessPolicy: /^No gym access$/i,
                  });

                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(initName);
                  const createdRow = plansPage.getRow(initName);
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(/1,?200/);
                  await expect(createdRow).toContainText(/Custom/i);
                  await expect(createdRow).toContainText(/\b30\b/);
                });

                await test.step(`3. Edit same facility plan to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editFacilityPlan(initName, {
                    name: updatedName,
                    price: 2450,
                    depositAmount: 200,
                    validityDays: 60,
                    isActive: true,
                  });

                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(/2,?450/);
                  await expect(editedRow).toContainText(/Custom/i);
                  await expect(editedRow).toContainText(/\b60\b/);
                  await expect(editedRow).toContainText(/Active/i);
                  await expect(plansPage.getEditButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                  await expect(plansPage.getDeleteButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                });

                await test.step(`4. Delete edited facility plan "${updatedName}" and verify removal`, async () => {
                  await plansPage.deleteFacilityPlan(updatedName, true);
                  await expect(plansPage.getRow(updatedName)).toBeHidden({ timeout: 20000 });
                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(updatedName);
                  await expect(plansPage.getRow(updatedName)).toBeHidden({ timeout: 10000 });
                });
              }
            );
          } else if (perm.canEditFacilityPlan && !perm.canDeleteFacilityPlan) {
            test(
              `Edit facility plan and verify Delete RBAC restriction in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@facility-plans', '@facility-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
                expect(perm.canAddFacilityPlan).toBe(true);
                expect(perm.canEditFacilityPlan).toBe(true);
                expect(perm.canDeleteFacilityPlan).toBe(false);
                expect(perm.editFacilityPlanButtonHidden).toBe(false);
                expect(perm.deleteFacilityPlanButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/facility-plans');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const { initName, updatedName } = generateFacilityPlanNames(branch.id, branchRole.label);

                await test.step(`1. Go to Facility Plans (/facility-plans) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await plansPage.gotoFacilityPlans();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/facility-plans') {
                    await plansPage.gotoFacilityPlans();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/facility-plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(plansPage.addFacilityPlanButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create target facility plan "${initName}" for Edit check`, async () => {
                  await plansPage.createFacilityPlan({
                    name: initName,
                    facilityType: 'Custom',
                    totalUnits: 6,
                    validityDays: 30,
                    price: 1100,
                    depositAmount: 100,
                    membershipRequirement: /^Required$/i,
                    accessPolicy: /^No gym access$/i,
                  });

                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(initName);
                  await expect(plansPage.getRow(initName)).toBeVisible({ timeout: 15000 });
                });

                await test.step(`3. Edit same facility plan to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editFacilityPlan(initName, {
                    name: updatedName,
                    price: 2250,
                    validityDays: 45,
                    isActive: true,
                  });

                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(/2,?250/);
                  await expect(editedRow).toContainText(/Custom/i);
                  await expect(editedRow).toContainText(/\b45\b/);
                  await expect(editedRow).toContainText(/Active/i);
                });

                await test.step(`4. Verify Delete action is hidden for ${branchRole.label} in ${branch.name}`, async () => {
                  await expect(plansPage.getEditButtonForRow(updatedName).first()).toBeVisible({ timeout: 5000 });
                  await expect(plansPage.getDeleteButtonForRow(updatedName).first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.deleteButtons.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          } else if (perm.canAccessFacilityPlans) {
            test(
              `Verify Edit & Delete Facility Plan RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@facility-plans', '@facility-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
                expect(perm.canEditFacilityPlan).toBe(false);
                expect(perm.canDeleteFacilityPlan).toBe(false);
                expect(perm.editFacilityPlanButtonHidden).toBe(true);
                expect(perm.deleteFacilityPlanButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/facility-plans');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Facility Plans (/facility-plans) as ${branchRole.label} and verify ${branch.name} read-only view`, async () => {
                  await plansPage.gotoFacilityPlans();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/facility-plans') {
                    await plansPage.gotoFacilityPlans();
                  }
                  await plansPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/facility-plans/);
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Verify ACTIONS column, Edit, Delete, and Add Facility Plan controls are hidden for ${branchRole.label}`, async () => {
                  await expect(plansPage.addFacilityPlanButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.colHeaderActions).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.editButtons.first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.deleteButtons.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          } else {
            test(
              `Verify Facility Plans route & Edit/Delete RBAC block in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@facility-plans', '@facility-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(false);
                expect(perm.canEditFacilityPlan).toBe(false);
                expect(perm.canDeleteFacilityPlan).toBe(false);
                expect(perm.editFacilityPlanButtonHidden).toBe(true);
                expect(perm.deleteFacilityPlanButtonHidden).toBe(true);
                expect(rbac.deniedRoutes).toContain('/facility-plans');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Delete"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Verify ${branch.name} and confirm Facility plans switcher card is hidden for ${branchRole.label}`, async () => {
                  await plansPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/plans') {
                    await plansPage.goto();
                  }
                  await plansPage.dismissBannerIfPresent(2500);
                  await expect(plansPage.facilityPlansCard.first()).toBeHidden({ timeout: 5000 });
                });

                await test.step(`2. Attempt direct /facility-plans navigation and verify RBAC block for ${branchRole.label}`, async () => {
                  await plansPage.navigate('/facility-plans');
                  await expect(page).toHaveURL(/.*\/(unauthorized|dashboard)/i, { timeout: 10000 });
                  await expect(plansPage.dataGrid.first()).toBeHidden({ timeout: 5000 });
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
