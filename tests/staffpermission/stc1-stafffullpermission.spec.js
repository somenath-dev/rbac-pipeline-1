// @ts-check
const { test, expect } = require('@playwright/test');
const { StaffPage } = require('../../pages/StaffPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Staff Full Permission (Add, Edit & Delete) Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /staff (modeled by pages/StaffPage.js)
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens /staff, adds new staff, verifies row, edits same staff, verifies updated row, deletes same edited staff, verifies removal, then adds another staff and verifies it in table
 *   2. Manager (is different for all the branches)   -> opens /staff (read-only), verifies Add Staff, ACTIONS column, Edit, more, and Delete staff controls are hidden
 *   3. Receptionist (is different for all branches)  -> opens /staff (read-only), verifies Add Staff, ACTIONS column, Edit, more, and Delete staff controls are hidden
 *   4. Trainer (is different for all the branches)   -> opens /staff (read-only), verifies Add Staff, ACTIONS column, Edit, more, and Delete staff controls are hidden
 */

/**
 * Generates strictly alphabetic initial and updated staff names plus valid 10-digit mobile numbers.
 * @param {string} branchId
 * @param {string} roleLabel
 */
function generateStaffTestData(branchId, roleLabel) {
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

  const timeTail = String(Date.now()).slice(-5);
  const randInit = String(Math.floor(100 + Math.random() * 900));
  const randEdit = String(Math.floor(100 + Math.random() * 900));
  const randSecond = String(Math.floor(100 + Math.random() * 900));

  return {
    initName: `Staff Auto ${branchPrefix} ${roleLabel} ${suffix}`,
    initPhone: `98${timeTail}${randInit}`,
    initRole: 'Trainer',
    updatedName: `Staff Edited ${branchPrefix} ${roleLabel} ${suffix}`,
    updatedPhone: `97${timeTail}${randEdit}`,
    updatedRole: 'Receptionist',
    secondName: `Staff Second ${branchPrefix} ${roleLabel} ${suffix}`,
    secondPhone: `96${timeTail}${randSecond}`,
    secondRole: 'Trainer',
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

test.describe('Staff Full Permission — Add, Edit & Delete (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canCreateStaff && perm.canEditStaff && perm.canDeleteStaff) {
            test(
              `Add, edit, delete staff, and add another staff in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@staff', '@staff-full-permission', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canViewStaff).toBe(true);
                expect(perm.canCreateStaff).toBe(true);
                expect(perm.canEditStaff).toBe(true);
                expect(perm.canDeleteStaff).toBe(true);
                expect(perm.addStaffButtonHidden).toBe(false);
                expect(perm.deleteStaffMenuHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/staff');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Add Staff"]');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.visibleSelectors).toContain('[role="menuitem"]:has-text("Delete staff")');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const staffPage = new StaffPage(page);
                const branchPage = new BranchPage(page);

                const {
                  initName,
                  initPhone,
                  initRole,
                  updatedName,
                  updatedPhone,
                  updatedRole,
                  secondName,
                  secondPhone,
                  secondRole,
                } = generateStaffTestData(branch.id, branchRole.label);

                await test.step(`1. Go to Staff (/staff) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await staffPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/staff') {
                    await staffPage.goto();
                  }
                  await staffPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/staff/);
                  await staffPage.dismissBannerIfPresent(2500);
                  await expect(staffPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(staffPage.addStaffButton.first()).toBeVisible({ timeout: 10000 });
                  await expect(staffPage.colHeaderActions.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Add new staff "${initName}" and verify creation in table`, async () => {
                  await staffPage.createStaff({
                    name: initName,
                    phone: initPhone,
                    role: initRole,
                    isActive: true,
                  });

                  await staffPage.clearSearch();
                  await staffPage.search(initName);

                  const createdRow = staffPage.getRow(initName).first();
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(new RegExp(initPhone.slice(-6)));
                  await expect(createdRow).toContainText(new RegExp(initRole, 'i'));
                  await expect(createdRow).toContainText(/Active/i);
                  await expect(staffPage.getEditButtonForRow(initName).first()).toBeVisible({ timeout: 5000 });
                  await expect(staffPage.getMoreButtonForRow(initName).first()).toBeVisible({ timeout: 5000 });
                });

                await test.step(`3. Edit same staff "${initName}" to "${updatedName}" and verify updated details`, async () => {
                  await staffPage.editStaff(initName, {
                    name: updatedName,
                    phone: updatedPhone,
                    role: updatedRole,
                    isActive: true,
                  });

                  await staffPage.clearSearch();
                  await staffPage.search(updatedName);

                  const editedRow = staffPage.getRow(updatedName).first();
                  await expect(editedRow).toBeVisible({ timeout: 15000 });
                  await expect(editedRow).toContainText(new RegExp(updatedPhone.slice(-6)));
                  await expect(editedRow).toContainText(new RegExp(updatedRole, 'i'));
                  await expect(editedRow).toContainText(/Active/i);
                  await expect(staffPage.getRow(initName)).toBeHidden({ timeout: 5000 });
                });

                await test.step(`4. Delete the same edited staff "${updatedName}" and verify removal`, async () => {
                  await staffPage.deleteStaff(updatedName, true);

                  await staffPage.clearSearch();
                  await staffPage.search(updatedName);
                  await expect(staffPage.getRow(updatedName)).toBeHidden({ timeout: 15000 });
                });

                await test.step(`5. After deleting staff, add another staff "${secondName}" and verify creation in table`, async () => {
                  await staffPage.clearSearch();
                  await staffPage.createStaff({
                    name: secondName,
                    phone: secondPhone,
                    role: secondRole,
                    isActive: true,
                  });

                  await staffPage.clearSearch();
                  await staffPage.search(secondName);

                  const secondRow = staffPage.getRow(secondName).first();
                  await expect(secondRow).toBeVisible({ timeout: 15000 });
                  await expect(secondRow).toContainText(new RegExp(secondPhone.slice(-6)));
                  await expect(secondRow).toContainText(new RegExp(secondRole, 'i'));
                  await expect(secondRow).toContainText(/Active/i);
                  await expect(staffPage.getEditButtonForRow(secondName).first()).toBeVisible({ timeout: 5000 });
                  await expect(staffPage.getMoreButtonForRow(secondName).first()).toBeVisible({ timeout: 5000 });
                });
              }
            );
          } else {
            test(
              `Verify Staff Add, Edit & Delete RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@staff', '@staff-full-permission', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canViewStaff).toBe(true);
                expect(perm.canCreateStaff).toBe(false);
                expect(perm.canEditStaff).toBe(false);
                expect(perm.canDeleteStaff).toBe(false);
                expect(perm.addStaffButtonHidden).toBe(true);
                expect(perm.deleteStaffMenuHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/staff');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Add Staff"]');
                expect(rbac.hiddenSelectors).toContain('[role="menuitem"]:has-text("Delete staff")');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const staffPage = new StaffPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Staff (/staff) as ${branchRole.label} and verify ${branch.name} read-only view`, async () => {
                  await staffPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/staff') {
                    await staffPage.goto();
                  }
                  await staffPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/staff/);
                  await staffPage.dismissBannerIfPresent(2500);
                  await expect(staffPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Verify Add Staff, ACTIONS column, Edit, more, and Delete staff controls are hidden for ${branchRole.label}`, async () => {
                  await expect(staffPage.addStaffButton.first()).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.colHeaderActions).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.editButtons.first()).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.moreButtons.first()).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.deleteButtons.first()).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.menuItemDelete.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
