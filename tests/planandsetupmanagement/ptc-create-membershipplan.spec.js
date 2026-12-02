// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Membership Plan Creation Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of tc6-create-lead.spec.js / tc7-delete-lead.spec.js
 * and drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /plans (modeled by pages/PlansPage.js; MembershipsPage.js covers /members/memberships)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens /plans, clicks Add Plan, creates membership plan, verifies in DataGrid
 *   2. Manager (is different for all the branches)   -> opens /plans, clicks Add Plan, creates membership plan, verifies in DataGrid
 *   3. Receptionist (is different for all branches)  -> opens /plans (read-only), verifies Add Plan button is hidden
 *   4. Trainer (is different for all the branches)   -> opens /plans (read-only), verifies Add Plan button is hidden
 */

/**
 * Generates a unique, strictly alphabetic membership plan name so searching and assertions are deterministic.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generatePlanName(branchId, roleLabel) {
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
  return `Membership Plan ${branchPrefix} ${roleLabel} ${suffix}`;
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

test.describe('Membership Plan Creation (Add Plan across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canAddPlan) {
            test(
              `Add membership plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@plans', '@membership-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPlans).toBe(true);
                expect(perm.canAddPlan).toBe(true);
                expect(perm.addPlanButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/plans');
                expect(rbac.visibleSelectors).toContain('button:has-text("Add Plan")');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const planName = generatePlanName(branch.id, branchRole.label);
                const planDuration = 45;
                const planPrice = 2499;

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

                await test.step(`2. Open Add Plan modal and create "${planName}"`, async () => {
                  await plansPage.createMembershipPlan({
                    name: planName,
                    duration: planDuration,
                    price: planPrice,
                    tags: ['rbac', 'membership'],
                    isActive: true,
                  });
                });

                await test.step('3. Search newly created membership plan and assert persistence in DataGrid', async () => {
                  await plansPage.clearSearch();
                  await plansPage.searchMembership(planName);

                  const createdRow = plansPage.getRow(planName);
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(new RegExp(`${planDuration}\\s*days`, 'i'));
                  await expect(createdRow).toContainText(/2,?499/);
                  await expect(createdRow).toContainText(/Active/i);
                });
              }
            );
          } else {
            test(
              `Verify Add Plan RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@plans', '@membership-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPlans).toBe(true);
                expect(perm.canAddPlan).toBe(false);
                expect(perm.addPlanButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/plans');
                expect(rbac.hiddenSelectors).toContain('button:has-text("Add Plan")');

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

                await test.step(`2. Verify Add Plan button is hidden for ${branchRole.label} in ${branch.name}`, async () => {
                  await expect(plansPage.addPlanButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(page.locator('button:has-text("Add Plan")')).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
