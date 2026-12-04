// @ts-check
const { test, expect } = require('@playwright/test');
const { PlansPage } = require('../../pages/PlansPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Facility Plan Edit & Delete Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows ptc4-create-facilityplan.spec.js and drives role capabilities from
 * tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /facility-plans (delegated cleanly via PlansPage -> FacilitiesPage POM)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - Does NOT create a new plan; locates an existing facility plan in each branch:
 *   1. Admin (is common all branch)                  -> selects existing facility plan, edits same plan, verifies edit, deletes same edited plan, verifies removal
 *   2. Manager (is different for all the branches)   -> selects existing facility plan, edits same plan, verifies edit, verifies Delete action is hidden
 *   3. Receptionist (is different for all branches)  -> opens /facility-plans (read-only), verifies ACTIONS column, Edit, and Delete buttons are hidden
 *   4. Trainer (is different for all the branches)   -> verifies Facility plans card is hidden and direct /facility-plans route is blocked (/unauthorized)
 */

/**
 * Generates an updated strictly alphabetic facility plan name.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generateUpdatedFacilityPlanName(branchId, roleLabel) {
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
  return `Facility Plan Edited ${branchPrefix} ${roleLabel} ${suffix}`;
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

/**
 * Selects an existing facility plan from the DataGrid without creating any new record.
 * Prefers an existing automated plan matching rolePattern or generic automated plans first,
 * otherwise falls back to the first visible row in the branch table.
 *
 * @param {PlansPage} plansPage
 * @param {RegExp} [preferredPattern]
 */
async function selectExistingFacilityPlan(plansPage, preferredPattern) {
  await plansPage.clearFacilityPlanSearch();
  await expect(
    plansPage.dataRows.first(),
    'Branch must have at least one existing facility plan in /facility-plans to edit/delete'
  ).toBeVisible({ timeout: 15000 });

  let targetRow = null;
  if (preferredPattern) {
    const preferredRow = plansPage.dataRows.filter({ hasText: preferredPattern }).first();
    if (await preferredRow.isVisible({ timeout: 1500 }).catch(() => false)) {
      targetRow = preferredRow;
    }
  }
  if (!targetRow) {
    const autoRow = plansPage.dataRows.filter({ hasText: /Facility Plan|Fac /i }).first();
    if (await autoRow.isVisible({ timeout: 1500 }).catch(() => false)) {
      targetRow = autoRow;
    }
  }
  if (!targetRow) {
    targetRow = plansPage.dataRows.first();
  }

  const cells = targetRow.locator('[role="gridcell"]');
  const existingName = ((await cells.nth(0).innerText().catch(() => '')) || '').trim();
  const existingType = ((await cells.nth(2).innerText().catch(() => '')) || '').trim();

  if (!existingName) {
    throw new Error('Could not read Name from existing facility plan row.');
  }

  await plansPage.searchFacilityPlan(existingName);
  await expect(plansPage.getRow(existingName)).toBeVisible({ timeout: 15000 });

  return {
    name: existingName,
    type: existingType || 'Custom',
  };
}

test.describe('Facility Plan Edit & Delete (Existing Plan Across Branches & Roles)', () => {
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
              `Edit and delete existing facility plan in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@facility-plans', '@facility-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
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

                const updatedName = generateUpdatedFacilityPlanName(branch.id, branchRole.label);
                let targetPlan;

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
                });

                await test.step('2. Locate and search an existing facility plan in DataGrid', async () => {
                  targetPlan = await selectExistingFacilityPlan(plansPage, /Facility Plan .* Admin/i);
                });

                await test.step(`3. Edit existing facility plan "${targetPlan.name}" to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editFacilityPlan(targetPlan.name, {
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
                  await expect(editedRow.getByRole('gridcell', { name: /2,?450/ })).toBeVisible();
                  await expect(editedRow.getByRole('gridcell', { name: targetPlan.type, exact: true })).toBeVisible();
                  await expect(editedRow.getByRole('gridcell', { name: '60', exact: true })).toBeVisible();
                  await expect(editedRow.getByRole('gridcell', { name: 'Active', exact: true })).toBeVisible();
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
              `Edit existing facility plan and verify Delete RBAC restriction in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@facility-plans', '@facility-plan-edit-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(150000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessFacilityPlans).toBe(true);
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

                const updatedName = generateUpdatedFacilityPlanName(branch.id, branchRole.label);
                let targetPlan;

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
                });

                await test.step('2. Locate and search an existing facility plan in DataGrid', async () => {
                  targetPlan = await selectExistingFacilityPlan(plansPage, /Facility Plan .* Manager/i);
                });

                await test.step(`3. Edit existing facility plan "${targetPlan.name}" to "${updatedName}" and verify updated row`, async () => {
                  await plansPage.editFacilityPlan(targetPlan.name, {
                    name: updatedName,
                    price: 2250,
                    validityDays: 45,
                    isActive: true,
                  });

                  await plansPage.clearFacilityPlanSearch();
                  await plansPage.searchFacilityPlan(updatedName);
                  const editedRow = plansPage.getRow(updatedName);
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow.getByRole('gridcell', { name: /2,?250/ })).toBeVisible();
                  await expect(editedRow.getByRole('gridcell', { name: targetPlan.type, exact: true })).toBeVisible();
                  await expect(editedRow.getByRole('gridcell', { name: '45', exact: true })).toBeVisible();
                  await expect(editedRow.getByRole('gridcell', { name: 'Active', exact: true })).toBeVisible();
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
