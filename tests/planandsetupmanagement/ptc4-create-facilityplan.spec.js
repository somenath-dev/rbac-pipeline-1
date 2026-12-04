// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Facility Plan Creation Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of ptc-create-membershipplan.spec.js & ptc2-create-serviceplan.spec.js
 * and drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /facility-plans (delegated cleanly via PlansPage -> FacilitiesPage POM)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens /facility-plans, clicks Add Facility Plan, creates facility plan, verifies in DataGrid
 *   2. Manager (is different for all the branches)   -> opens /facility-plans, clicks Add Facility Plan, creates facility plan, verifies in DataGrid
 *   3. Receptionist (is different for all branches)  -> opens /facility-plans (read-only), verifies Add Facility Plan button is hidden
 *   4. Trainer (is different for all the branches)   -> verifies Facility plans card is hidden and direct /facility-plans route is blocked (/unauthorized)
 */

/**
 * Generates a unique, strictly alphabetic facility plan name so searching and assertions are deterministic.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generateFacilityPlanName(branchId, roleLabel) {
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
  return `Facility Plan ${branchPrefix} ${roleLabel} ${suffix}`;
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

test.describe('Facility Plan Creation (Add Facility Plan across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canAddFacilityPlan) {
            test(
              `Add facility plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@facility-plans', '@facility-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
                expect(perm.canAddFacilityPlan).toBe(true);
                expect(perm.addFacilityPlanButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/facility-plans');
                expect(rbac.visibleSelectors).toContain('button:has-text("Add Facility Plan")');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const facilityPlanName = generateFacilityPlanName(branch.id, branchRole.label);
                const facilityType = 'Custom';
                const totalUnits = 12;
                const validityDays = 45;
                const price = 1750;
                const depositAmount = 250;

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

                await test.step(`2. Open Add Facility Plan modal and create "${facilityPlanName}"`, async () => {
                  await plansPage.createFacilityPlan({
                    name: facilityPlanName,
                    facilityType,
                    totalUnits,
                    validityDays,
                    price,
                    depositAmount,
                    membershipRequirement: /^Required$/i,
                    accessPolicy: /^No gym access$/i,
                  });
                });

                await test.step('3. Search newly created facility plan and assert persistence in DataGrid', async () => {
                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(facilityPlanName);

                  const createdRow = plansPage.getRow(facilityPlanName);
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow.getByRole('gridcell', { name: /1,?750/ })).toBeVisible();
                  await expect(createdRow.getByRole('gridcell', { name: new RegExp(`^${facilityType}$`, 'i') })).toBeVisible();
                  await expect(createdRow.getByRole('gridcell', { name: String(validityDays), exact: true })).toBeVisible();
                  await expect(createdRow.getByRole('gridcell', { name: 'Required', exact: true })).toBeVisible();
                  await expect(createdRow.getByRole('gridcell', { name: 'No gym access', exact: true })).toBeVisible();
                  await expect(createdRow.getByRole('gridcell', { name: 'Active', exact: true })).toBeVisible();
                });
              }
            );
          } else if (perm.canAccessFacilityPlans) {
            test(
              `Verify Add Facility Plan RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@facility-plans', '@facility-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
                expect(perm.canAddFacilityPlan).toBe(false);
                expect(perm.addFacilityPlanButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/facility-plans');
                expect(rbac.hiddenSelectors).toContain('button:has-text("Add Facility Plan")');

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

                await test.step(`2. Verify Add Facility Plan button is hidden for ${branchRole.label} in ${branch.name}`, async () => {
                  await expect(plansPage.addFacilityPlanButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(page.locator('button:has-text("Add Facility Plan")')).toBeHidden({ timeout: 5000 });
                });
              }
            );
          } else {
            test(
              `Verify Facility Plans route & Add Facility Plan RBAC block in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@facility-plans', '@facility-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(false);
                expect(perm.canAddFacilityPlan).toBe(false);
                expect(perm.addFacilityPlanButtonHidden).toBe(true);
                expect(rbac.deniedRoutes).toContain('/facility-plans');
                expect(rbac.hiddenSelectors).toContain('button:has-text("Add Facility Plan")');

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
                  await expect(plansPage.addFacilityPlanButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(plansPage.dataGrid.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
