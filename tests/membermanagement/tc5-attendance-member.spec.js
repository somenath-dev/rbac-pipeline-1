// @ts-check
const { test, expect } = require('@playwright/test');
const { AttendancePage } = require('../../pages/AttendancePage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Attendance Manual Punch (Check-In & Check-Out for Member & Staff) Test Suite
 * across Multi-Branch & Multi-Role RBAC Architecture.
 *
 * Follows the exact architecture of tc1-tc4 in tests/membermanagement/ and drives
 * role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)         -> Manual Punch Check-In & Check-Out for Member, then Staff
 *   2. Manager (is different for all the branches)      -> Manual Punch Check-In & Check-Out for Member, then Staff
 *   3. Receptionist (is different for all the branches) -> Manual Punch Check-In & Check-Out for Member, then Staff
 *   4. Trainer (is different for all the branches)      -> Verifies Manual Punch RBAC restriction (manualPunchHidden: true)
 */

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
  expect(rbac.allowedRoutes).toContain('/attendance');
  return { perm, rbac };
}

/**
 * Executes a full Manual Punch Check-In followed by Check-Out for either a Member or Staff row:
 * 1. Switches to the target table tab (Members or Staff) and clears prior search filters.
 * 2. Opens Manual Punch, selects target category (Member/Staff), picks a candidate eligible for check-in, and saves.
 * 3. Searches the punched person in the attendance table and verifies an active IN row with Check-out action.
 * 4. Checks out that exact same person via the Check-out confirmation modal and verifies status becomes OUT.
 *
 * @param {import('@playwright/test').Page} page
 * @param {AttendancePage} attendancePage
 * @param {'member' | 'staff'} targetType
 */
async function runManualPunchCheckInAndCheckOut(page, attendancePage, targetType) {
  const label = targetType === 'staff' ? 'Staff' : 'Member';
  const tableLabel = targetType === 'staff' ? 'Staff' : 'Members';
  let punchedName = '';
  let activeCheckedInRow;

  await test.step(`${tableLabel} table: Manual punch a ${label} to Check In`, async () => {
    await attendancePage.clearSearch();
    if (targetType === 'staff') {
      await attendancePage.filterByStaff();
    } else {
      await attendancePage.filterByMembers();
    }

    punchedName = await attendancePage.checkInAvailablePerson(targetType);
    expect(punchedName.length, `Expected selected ${label} name from Manual Punch`).toBeGreaterThan(0);

    await attendancePage.search(punchedName);
    await attendancePage.scrollTableRight();
    activeCheckedInRow = attendancePage
      .getRowByName(punchedName)
      .filter({ has: page.locator('button[aria-label="Check-out"]') })
      .first();

    await expect(activeCheckedInRow).toBeVisible({ timeout: 15000 });
    await expect(attendancePage.getStatusCellForRow(activeCheckedInRow)).toHaveText(/^IN$/i);
    await expect(activeCheckedInRow).toContainText(new RegExp(label, 'i'));
    await expect(attendancePage.getCheckOutButtonForRow(activeCheckedInRow).first()).toBeVisible({ timeout: 10000 });
  });

  await test.step(`${tableLabel} table: Click Check-out button for same ${label} ("${punchedName}") and verify OUT status`, async () => {
    await attendancePage.checkOutMember(activeCheckedInRow);

    await attendancePage.search(punchedName);
    await attendancePage.scrollTableRight();
    await expect(activeCheckedInRow).toBeHidden({ timeout: 10000 });

    const checkedOutRow = attendancePage
      .getRowByName(punchedName)
      .filter({ has: page.locator('[data-field="status"]').filter({ hasText: /^OUT$/i }) })
      .first();
    await expect(checkedOutRow).toBeVisible({ timeout: 15000 });
    await expect(attendancePage.getStatusCellForRow(checkedOutRow)).toHaveText(/^OUT$/i);
  });

  return punchedName;
}

test.describe('Member and Staff Attendance (Manual Punch Check-In & Check-Out)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (!perm.manualPunchHidden) {
            test(
              `Manual punch Check-In and Check-Out for Member and Staff in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@attendance', '@manual-punch', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.manualPunchHidden).toBe(false);
                if (branchRole.role !== 'admin') {
                  expect(rbac.visibleSelectors).toContain('button:has-text("Manual Punch")');
                }

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const attendancePage = new AttendancePage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Attendance module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await attendancePage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await attendancePage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/attendance/);
                  await attendancePage.dismissBannerIfPresent(2500);
                  await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(attendancePage.manualPunchButton.first()).toBeVisible({ timeout: 10000 });
                });

                await runManualPunchCheckInAndCheckOut(page, attendancePage, 'member');
                await runManualPunchCheckInAndCheckOut(page, attendancePage, 'staff');
              }
            );
          } else {
            test(
              `Verify Manual Punch restriction on Attendance in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@attendance', '@manual-punch', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(60000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.manualPunchHidden).toBe(true);
                expect(rbac.hiddenSelectors).toContain('button:has-text("Manual Punch")');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const attendancePage = new AttendancePage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Attendance module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await attendancePage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await attendancePage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/attendance/);
                  await attendancePage.dismissBannerIfPresent(2500);
                  await expect(attendancePage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Verify Manual Punch button is hidden for ${branchRole.label}`, async () => {
                  await expect(
                    attendancePage.manualPunchButton.first(),
                    `Manual Punch button must be hidden for ${branchRole.label} in ${branch.name}`
                  ).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
