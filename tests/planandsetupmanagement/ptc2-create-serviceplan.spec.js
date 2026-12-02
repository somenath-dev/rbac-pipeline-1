// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Service Plan Creation Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of ptc-create-membershipplan.spec.js
 * and drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /session-plans (modeled by pages/PlansPage.js, also aliased as ServicePlansPage / SessionPlansPage)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens /session-plans, clicks Add Service, creates service plan, verifies in DataGrid
 *   2. Manager (is different for all the branches)   -> opens /session-plans, clicks Add Service, creates service plan, verifies in DataGrid
 *   3. Receptionist (is different for all branches)  -> opens /session-plans (read-only), verifies Add Service button is hidden
 *   4. Trainer (is different for all the branches)   -> opens /session-plans (read-only), verifies Add Service button is hidden
 */

/**
 * Generates a unique, strictly alphabetic service plan name so searching and assertions are deterministic.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generateServiceName(branchId, roleLabel) {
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
  return `Service Plan ${branchPrefix} ${roleLabel} ${suffix}`;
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

test.describe('Service Plan Creation (Add Service across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canAddServicePlan) {
            test(
              `Add service plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@session-plans', '@service-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessServicePlans).toBe(true);
                expect(perm.canAddServicePlan).toBe(true);
                expect(perm.addServiceButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/session-plans');
                expect(rbac.visibleSelectors).toContain('button:has-text("Add Service")');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const plansPage = new PlansPage(page);
                const branchPage = new BranchPage(page);

                const serviceName = generateServiceName(branch.id, branchRole.label);
                const serviceSessions = 10;
                const serviceValidityDays = 45;
                const serviceMinutes = 60;
                const servicePrice = 2499;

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

                await test.step(`2. Open Add Service modal and create "${serviceName}"`, async () => {
                  await plansPage.createServicePlan({
                    name: serviceName,
                    numberOfClasses: serviceSessions,
                    validityDays: serviceValidityDays,
                    sessionMinutes: serviceMinutes,
                    price: servicePrice,
                    description: 'Automated RBAC service plan creation verification',
                  });
                });

                await test.step('3. Search newly created service plan and assert persistence in DataGrid', async () => {
                  await plansPage.clearSessionSearch();
                  await plansPage.searchSession(serviceName);

                  const createdRow = plansPage.getRow(serviceName);
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(new RegExp(`${serviceSessions}\\s*sessions`, 'i'));
                  await expect(createdRow).toContainText(/2,?499/);
                  await expect(createdRow).toContainText(new RegExp(`${serviceValidityDays}\\s*days`, 'i'));
                  await expect(createdRow).toContainText(/Active/i);
                });
              }
            );
          } else {
            test(
              `Verify Add Service RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@session-plans', '@service-plan-create', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessServicePlans).toBe(true);
                expect(perm.canAddServicePlan).toBe(false);
                expect(perm.addServiceButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/session-plans');
                expect(rbac.hiddenSelectors).toContain('button:has-text("Add Service")');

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

                await test.step(`2. Verify Add Service button is hidden for ${branchRole.label} in ${branch.name}`, async () => {
                  await expect(plansPage.addServiceButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(page.locator('button:has-text("Add Service")')).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
