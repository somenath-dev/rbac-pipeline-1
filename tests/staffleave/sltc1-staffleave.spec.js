// @ts-check
const { test, expect } = require('@playwright/test');
const { StaffPage } = require('../../pages/StaffPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Staff Leave Application Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /staff/leaves (modeled by pages/StaffPage.js)
 * Flow:  Go to /staff/leaves -> click Apply for leave -> select Casual leave ->
 *        fill From 21/12/2026 & To 21/12/2026 -> click Send request ->
 *        verify Pending request in My leaves & Requests -> withdraw request for repeatability
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens /staff/leaves, applies Casual leave (21/12/2026 to 21/12/2026), verifies persistence, withdraws request
 *   2. Manager (is different for all the branches)   -> opens /staff/leaves, applies Casual leave (21/12/2026 to 21/12/2026), verifies persistence, withdraws request
 *   3. Receptionist (is different for all branches)  -> verifies Apply for leave is hidden and /staff/leaves redirects to /unauthorized
 *   4. Trainer (is different for all the branches)   -> verifies Apply for leave is hidden and /staff/leaves redirects to /unauthorized
 */

const TARGET_LEAVE_TYPE = 'Casual leave';
const TARGET_FROM_DATE = '21/12/2026';
const TARGET_TO_DATE = '21/12/2026';
const TARGET_DISPLAY_DATE = '21 Dec 2026';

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

test.describe('Staff Leave Application — Apply for Leave (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canAccessStaffLeaves && perm.canApplyStaffLeave) {
            test(
              `Apply for Casual leave (21/12/2026) in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@staff', '@staff-leave', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessStaffLeaves).toBe(true);
                expect(perm.canApplyStaffLeave).toBe(true);
                expect(perm.applyLeaveButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/staff/leaves');
                expect(rbac.visibleSelectors).toContain('button[data-testid="leave-apply"]');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const staffPage = new StaffPage(page);
                const branchPage = new BranchPage(page);

                let leaveSubmitted = false;
                let leaveWithdrawn = false;

                await test.step(`1. Go to Staff Leaves (/staff/leaves) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await staffPage.gotoLeaves();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/staff/leaves') {
                    await staffPage.gotoLeaves();
                  }
                  await staffPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/staff\/leaves/);
                  await staffPage.dismissBannerIfPresent(2500);
                  await expect(staffPage.leavesPageContainer).toBeVisible({ timeout: 15000 });
                  await expect(staffPage.applyLeaveButton.first()).toBeVisible({ timeout: 10000 });
                });

                try {
                  await test.step(`2. Apply for ${TARGET_LEAVE_TYPE} from ${TARGET_FROM_DATE} to ${TARGET_TO_DATE} and click Send request`, async () => {
                    await staffPage.applyForLeave({
                      leaveType: TARGET_LEAVE_TYPE,
                      fromDate: TARGET_FROM_DATE,
                      toDate: TARGET_TO_DATE,
                    });
                    leaveSubmitted = true;
                  });

                  await test.step(`3. Verify pending ${TARGET_LEAVE_TYPE} request for ${TARGET_DISPLAY_DATE} in My leaves and Requests`, async () => {
                    await staffPage.openLeavesTab('mine');
                    const myPendingCard = staffPage
                      .getMyLeaveCard(TARGET_DISPLAY_DATE, TARGET_LEAVE_TYPE, 'Pending')
                      .first();
                    await expect(myPendingCard).toBeVisible({ timeout: 15000 });
                    await expect(myPendingCard).toContainText(/1 day/i);

                    await staffPage.openLeavesTab('requests');
                    const pendingFilter = staffPage.requestsPendingFilter.first();
                    if (await pendingFilter.isVisible({ timeout: 2000 }).catch(() => false)) {
                      await pendingFilter.click();
                    }
                    const pendingRow = staffPage
                      .getLeaveRequestRow(TARGET_DISPLAY_DATE, TARGET_LEAVE_TYPE, 'Pending')
                      .first();
                    await expect(pendingRow).toBeVisible({ timeout: 15000 });
                    await expect(pendingRow).toContainText(/1 day/i);
                  });

                  await test.step(`4. Withdraw pending ${TARGET_DISPLAY_DATE} leave request to keep suite repeatable`, async () => {
                    const withdrawn = await staffPage.withdrawPendingLeave(TARGET_DISPLAY_DATE, TARGET_LEAVE_TYPE);
                    expect(withdrawn).toBe(true);
                    leaveWithdrawn = true;

                    await expect(
                      staffPage.getMyLeaveCard(TARGET_DISPLAY_DATE, TARGET_LEAVE_TYPE, 'Pending')
                    ).toBeHidden({ timeout: 10000 });
                    await expect(
                      staffPage.getMyLeaveCard(TARGET_DISPLAY_DATE, TARGET_LEAVE_TYPE, 'Cancelled').first()
                    ).toBeVisible({ timeout: 15000 });
                  });
                } finally {
                  if (leaveSubmitted && !leaveWithdrawn && !page.isClosed()) {
                    try {
                      await staffPage.withdrawPendingLeave(TARGET_DISPLAY_DATE, TARGET_LEAVE_TYPE);
                    } catch {
                      // Best-effort cleanup if interrupted before withdrawal
                    }
                  }
                }
              }
            );
          } else {
            test(
              `Verify Staff Leaves RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@staff', '@staff-leave', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessStaffLeaves).toBe(false);
                expect(perm.canApplyStaffLeave).toBe(false);
                expect(perm.applyLeaveButtonHidden).toBe(true);
                expect(rbac.deniedRoutes).toContain('/staff/leaves');
                expect(rbac.hiddenSelectors).toContain('button[data-testid="leave-apply"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const staffPage = new StaffPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Verify ${branch.name} on /staff and confirm Apply for leave control is hidden for ${branchRole.label}`, async () => {
                  await staffPage.navigate('/staff');
                  await branchPage.ensureBranch(branch.name);
                  await staffPage.waitForAppReady();
                  await staffPage.dismissBannerIfPresent(2500);
                  await expect(staffPage.applyLeaveButton.first()).toBeHidden({ timeout: 5000 });
                });

                await test.step(`2. Attempt direct /staff/leaves navigation and verify RBAC block for ${branchRole.label}`, async () => {
                  await staffPage.gotoLeaves();
                  await expect(page).toHaveURL(/.*\/(unauthorized|dashboard)/i, { timeout: 15000 });
                  if (/unauthorized/i.test(page.url())) {
                    await expect(staffPage.unauthorizedHeading).toBeVisible({ timeout: 10000 });
                  }
                  await expect(staffPage.leavesPageContainer).toBeHidden({ timeout: 5000 });
                  await expect(staffPage.applyLeaveButton.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
