// @ts-check
const { test, expect } = require('@playwright/test');
const { StaffPage } = require('../../pages/StaffPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');
const credentials = require('../support/credentials.js');

/**
 * Staff Manage Permission — Edit Staff Role Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /staff (modeled by pages/StaffPage.js)
 * Flow:  Go to Staff (/staff) -> select one particular staff member -> Edit -> change Role -> Save -> verify updated role -> restore original role
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens /staff, selects one particular non-Admin staff, edits their role via Edit Staff dialog, verifies role change, and restores original role
 *   2. Manager (is different for all the branches)   -> opens /staff (read-only), verifies Staff Roles card, ACTIONS column, Edit, and more controls are hidden
 *   3. Receptionist (is different for all branches)  -> opens /staff (read-only), verifies Staff Roles card, ACTIONS column, Edit, and more controls are hidden
 *   4. Trainer (is different for all the branches)   -> opens /staff (read-only), verifies Staff Roles card, ACTIONS column, Edit, and more controls are hidden
 */

/**
 * Escapes special regex characters for safe pattern matching.
 * @param {string} value
 */
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Collects all configured login emails from credentials.js so non-auth staff rows are preferred when selecting a target.
 * @returns {Set<string>}
 */
function getProtectedAuthEmails() {
  const emails = new Set();
  if (credentials.admin && credentials.admin.email) {
    emails.add(credentials.admin.email.toLowerCase());
  }
  if (credentials.branches) {
    for (const branchConfig of Object.values(credentials.branches)) {
      for (const entry of Object.values(branchConfig)) {
        if (entry && typeof entry === 'object' && entry.email) {
          emails.add(entry.email.toLowerCase());
        }
      }
    }
  }
  return emails;
}

/**
 * Picks a new target role distinct from the staff member's current role.
 * @param {string} currentRole
 */
function chooseNewRole(currentRole) {
  if (/^Trainer$/i.test(currentRole)) return 'Receptionist';
  if (/^Receptionist$/i.test(currentRole)) return 'Trainer';
  return 'Trainer';
}

/**
 * Inspects visible rows on /staff and selects one particular non-Admin staff member whose role can be edited.
 * Prefers non-auth rows when present and otherwise selects an editable Trainer/Receptionist row safely.
 * @param {StaffPage} staffPage
 */
async function pickTargetStaffMember(staffPage) {
  const protectedEmails = getProtectedAuthEmails();
  const count = await staffPage.dataRows.count();
  const candidates = [];

  for (let i = 0; i < count; i++) {
    const row = staffPage.dataRows.nth(i);
    const cells = row.locator('.MuiDataGrid-cell, [role="gridcell"]');
    const cell0Text = (await cells.nth(0).innerText().catch(() => '')) || '';
    const originalRole = ((await cells.nth(1).innerText().catch(() => '')) || '').trim();

    if (!originalRole || /^Admin$/i.test(originalRole)) {
      continue;
    }

    const editVisible = await staffPage.getEditButtonForRow(row).first().isVisible({ timeout: 500 }).catch(() => false);
    if (!editVisible) {
      continue;
    }

    const lines = cell0Text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const staffName = lines[0] || '';
    if (!staffName) {
      continue;
    }

    const emailMatch = cell0Text.match(/[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/);
    const email = emailMatch ? emailMatch[0] : '';
    const isProtectedAuth = Boolean(email && protectedEmails.has(email.toLowerCase()));
    const isTrainerOrReceptionist = /^(Trainer|Receptionist)$/i.test(originalRole);

    candidates.push({
      staffName,
      email,
      originalRole,
      identifier: email ? new RegExp(escapeRegExp(email), 'i') : new RegExp(escapeRegExp(staffName), 'i'),
      isProtectedAuth,
      isTrainerOrReceptionist,
    });
  }

  candidates.sort((a, b) => {
    if (a.isProtectedAuth !== b.isProtectedAuth) return a.isProtectedAuth ? 1 : -1;
    if (a.isTrainerOrReceptionist !== b.isTrainerOrReceptionist) return a.isTrainerOrReceptionist ? -1 : 1;
    return 0;
  });

  if (candidates.length === 0) {
    throw new Error('No editable non-Admin staff member found in the Staff DataGrid.');
  }

  return candidates[0];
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

test.describe('Staff Manage Permission — Select Staff & Edit Role (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canEditStaff && perm.canEditStaffRole) {
            test(
              `Select particular staff and edit staff role in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@staff', '@staff-manage-permission', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canViewStaff).toBe(true);
                expect(perm.canEditStaff).toBe(true);
                expect(perm.canEditStaffRole).toBe(true);
                expect(perm.staffRolesCardHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/staff');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Edit"]');
                expect(rbac.visibleSelectors).toContain('button[role="radio"]:has-text("Staff Roles")');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const staffPage = new StaffPage(page);
                const branchPage = new BranchPage(page);

                /** @type {{ staffName: string, email: string, originalRole: string, identifier: RegExp } | null} */
                let targetStaff = null;
                let newRole = '';
                let roleEdited = false;
                let roleRestored = false;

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
                  await expect(staffPage.dataRows.first()).toBeVisible({ timeout: 15000 });
                  await expect(staffPage.staffRolesCard.first()).toBeVisible({ timeout: 10000 });
                  await expect(staffPage.colHeaderActions.first()).toBeVisible({ timeout: 10000 });
                });

                try {
                  await test.step('2. Select one particular existing staff member from the Staff list', async () => {
                    await staffPage.clearSearch();
                    await expect(staffPage.dataRows.first()).toBeVisible({ timeout: 15000 });
                    targetStaff = await pickTargetStaffMember(staffPage);
                    newRole = chooseNewRole(targetStaff.originalRole);

                    await staffPage.search(targetStaff.staffName);
                    const targetRow = staffPage.getRow(targetStaff.identifier).first();
                    await expect(targetRow).toBeVisible({ timeout: 15000 });
                    await expect(staffPage.getRoleCellForRow(targetRow)).toHaveText(
                      new RegExp(`^${escapeRegExp(targetStaff.originalRole)}$`, 'i'),
                      { timeout: 10000 }
                    );
                    await expect(staffPage.getEditButtonForRow(targetRow).first()).toBeVisible({ timeout: 5000 });
                  });

                  await test.step(`3. Edit selected staff "${targetStaff.staffName}" role from ${targetStaff.originalRole} to ${newRole}`, async () => {
                    await staffPage.editStaffRole(targetStaff.identifier, newRole);
                    roleEdited = true;

                    await staffPage.clearSearch();
                    await staffPage.search(targetStaff.staffName);

                    const updatedRow = staffPage.getRow(targetStaff.identifier).first();
                    await expect(updatedRow).toBeVisible({ timeout: 15000 });
                    await expect(staffPage.getRoleCellForRow(updatedRow)).toHaveText(
                      new RegExp(`^${escapeRegExp(newRole)}$`, 'i'),
                      { timeout: 15000 }
                    );
                  });

                  await test.step(`4. Restore selected staff "${targetStaff.staffName}" back to original role ${targetStaff.originalRole}`, async () => {
                    await staffPage.editStaffRole(targetStaff.identifier, targetStaff.originalRole);
                    roleRestored = true;

                    await staffPage.clearSearch();
                    await staffPage.search(targetStaff.staffName);

                    const restoredRow = staffPage.getRow(targetStaff.identifier).first();
                    await expect(restoredRow).toBeVisible({ timeout: 15000 });
                    await expect(staffPage.getRoleCellForRow(restoredRow)).toHaveText(
                      new RegExp(`^${escapeRegExp(targetStaff.originalRole)}$`, 'i'),
                      { timeout: 15000 }
                    );
                  });
                } finally {
                  if (roleEdited && !roleRestored && targetStaff && !page.isClosed()) {
                    try {
                      await staffPage.clearSearch();
                      await staffPage.search(targetStaff.staffName);
                      await staffPage.editStaffRole(targetStaff.identifier, targetStaff.originalRole);
                    } catch {
                      // Best-effort cleanup if test was interrupted mid-edit
                    }
                  }
                }
              }
            );
          } else {
            test(
              `Verify Staff Role edit RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@staff', '@staff-manage-permission', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canViewStaff).toBe(true);
                expect(perm.canEditStaff).toBe(false);
                expect(perm.canEditStaffRole).toBe(false);
                expect(perm.staffRolesCardHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/staff');
                expect(rbac.hiddenSelectors).toContain('button[role="radio"]:has-text("Staff Roles")');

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
                  await expect(staffPage.dataRows.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Verify Staff Roles card and row Edit role controls are hidden for ${branchRole.label}`, async () => {
                  await expect(staffPage.staffRolesCard.first()).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.colHeaderActions).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.editButtons.first()).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.moreButtons.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
