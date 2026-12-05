// @ts-check
const { test, expect } = require('@playwright/test');
const { MembersPage } = require('../../pages/MembersPage.js');
const { SalesPage } = require('../../pages/SalesPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Member POS Membership Sale Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the repository RBAC suite architecture driven by
 * tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /members -> row Sell action -> New Sale POS modal -> Memberships -> Complete Sale
 * POMs:  pages/MembersPage.js & pages/SalesPage.js
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - Targets one particular member per branch:
 *   1. Admin (is common all branch)                  -> locates member on /members, clicks Sell, sells Membership plan, verifies receipt & Active status
 *   2. Manager (is different for all the branches)   -> locates member on /members, clicks Sell, sells Membership plan, verifies receipt & Active status
 *   3. Receptionist (is different for all branches)  -> locates member on /members, clicks Sell, sells Membership plan, verifies receipt & Active status
 *   4. Trainer (is different for all the branches)   -> verifies Sell button is hidden on /members row and inside Member Details dialog
 */

/**
 * Escapes special regex characters for safe substring/name matching.
 * @param {string} value
 */
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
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
 * Locates and searches one target member on /members in the active branch.
 * Reuses sharedMemberName when already selected in the branch suite, otherwise
 * selects the first available existing member (preferring Inactive/automated rows).
 *
 * @param {MembersPage} membersPage
 * @param {string} [sharedMemberName]
 */
async function resolveAndSearchTargetMember(membersPage, sharedMemberName) {
  await membersPage.clearSearch();
  await membersPage.selectStatusTab('all');
  await expect(
    membersPage.tableRows.first(),
    'Expected at least one member in /members directory'
  ).toBeVisible({ timeout: 15000 });

  if (sharedMemberName) {
    await membersPage.search(sharedMemberName);
    const sharedRow = membersPage.getRowByText(new RegExp(escapeRegExp(sharedMemberName), 'i')).first();
    if (await sharedRow.isVisible({ timeout: 5000 }).catch(() => false)) {
      return { row: sharedRow, memberName: sharedMemberName };
    }
    await membersPage.clearSearch();
  }

  let candidateRow = null;
  if (await membersPage.inactiveMembersTab.first().isVisible({ timeout: 2000 }).catch(() => false)) {
    await membersPage.selectStatusTab('inactive');
    const autoInactive = membersPage.tableRows.filter({ hasText: /Main|Max|Basic|Member|Test/i }).first();
    if (await autoInactive.isVisible({ timeout: 2000 }).catch(() => false)) {
      candidateRow = autoInactive;
    } else if (await membersPage.tableRows.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      candidateRow = membersPage.tableRows.first();
    }
    if (!candidateRow) {
      await membersPage.selectStatusTab('all');
    }
  }

  if (!candidateRow) {
    const autoAll = membersPage.tableRows.filter({ hasText: /Main|Max|Basic|Member|Test/i }).first();
    candidateRow = (await autoAll.isVisible({ timeout: 2000 }).catch(() => false))
      ? autoAll
      : membersPage.tableRows.first();
  }

  const nameBadge = candidateRow.locator('.member-cell-name, p.member-cell-name').first();
  let memberName = (await nameBadge.innerText().catch(() => '')).trim();
  if (!memberName) {
    const cellText = (await candidateRow.locator('[role="gridcell"]').first().innerText().catch(() => '')) || '';
    memberName = (cellText.split('\n').map((s) => s.trim()).filter(Boolean)[0]) || '';
  }
  if (!memberName) {
    throw new Error('Could not determine target member name from /members table row.');
  }

  await membersPage.selectStatusTab('all');
  await membersPage.search(memberName);
  const resolvedRow = membersPage.getRowByText(new RegExp(escapeRegExp(memberName), 'i')).first();
  await expect(resolvedRow).toBeVisible({ timeout: 15000 });

  return { row: resolvedRow, memberName };
}

test.describe('POS Membership Sale from Members Page (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      // Keeps one particular member targeted consistently across roles in this branch
      let branchTargetMemberName = '';

      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canSellMembership) {
            test(
              `Sell membership to a member in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@pos', '@sell-membership', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canSellMembership).toBe(true);
                expect(perm.sellButtonHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/members');
                expect(rbac.visibleSelectors).toContain('button[aria-label="Sell"]');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const membersPage = new MembersPage(page);
                const salesPage = new SalesPage(page);
                const branchPage = new BranchPage(page);

                let resolved;
                let saleResult;

                await test.step(`1. Go to Members (/members) as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/members') {
                    await membersPage.goto();
                  }
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step(`2. Locate target member and open New Sale POS dialog`, async () => {
                  resolved = await resolveAndSearchTargetMember(membersPage, branchTargetMemberName);
                  branchTargetMemberName = resolved.memberName;

                  const sellBtn = membersPage.getSellButtonForRow(resolved.row).first();
                  await expect(sellBtn).toBeVisible({ timeout: 10000 });

                  const saleDialog = await membersPage.openSellDialogForRow(resolved.row);
                  await expect(saleDialog).toContainText(new RegExp(escapeRegExp(resolved.memberName), 'i'));
                });

                await test.step('3. Select Membership plan, add subscription to cart, pay Cash, and complete sale', async () => {
                  saleResult = await salesPage.sellMembershipInPos({
                    startDateMode: 'auto',
                    paymentStatus: 'Full paid',
                    paymentMethod: 'Cash',
                    notes: `Membership sale by ${branchRole.label} in ${branch.name}`,
                    finishAfterReceipt: true,
                  });

                  expect(saleResult.receiptText).toMatch(/sale completed/i);
                  expect(saleResult.receiptText).toMatch(/order completed/i);
                  expect(saleResult.receiptText).toMatch(/payment paid/i);
                  expect(saleResult.receiptText).toMatch(/invoice paid/i);
                  expect(saleResult.receiptText).toMatch(new RegExp(escapeRegExp(resolved.memberName), 'i'));
                  expect(saleResult.receiptText).toMatch(new RegExp(escapeRegExp(saleResult.planName), 'i'));
                });

                await test.step(`4. Search "${resolved.memberName}" on /members and assert Active status`, async () => {
                  await membersPage.selectStatusTab('all');
                  await membersPage.search(resolved.memberName);
                  const updatedRow = membersPage.getRowByText(new RegExp(escapeRegExp(resolved.memberName), 'i')).first();
                  await expect(updatedRow).toBeVisible({ timeout: 15000 });
                  await expect(updatedRow.getByRole('gridcell', { name: /^active$/i })).toBeVisible({ timeout: 15000 });
                });
              }
            );
          } else {
            test(
              `Verify Sell Membership RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@pos', '@sell-membership', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canSellMembership).toBe(false);
                expect(perm.sellButtonHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/members');
                expect(rbac.hiddenSelectors).toContain('button[aria-label="Sell"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                let resolved;

                await test.step(`1. Go to Members (/members) as ${branchRole.label}, verify ${branch.name}, and locate target member`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (new URL(page.url()).pathname !== '/members') {
                    await membersPage.goto();
                  }
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });

                  resolved = await resolveAndSearchTargetMember(membersPage, branchTargetMemberName);
                  branchTargetMemberName = resolved.memberName;
                });

                await test.step(`2. Verify Sell button is hidden on row and inside Member Details dialog for ${branchRole.label}`, async () => {
                  await expect(membersPage.getSellButtonForRow(resolved.row).first()).toBeHidden({ timeout: 5000 });
                  await expect(page.locator('button[aria-label="Sell"]')).toBeHidden({ timeout: 5000 });

                  const drawer = await membersPage.openMemberProfile(resolved.row);
                  const drawerSellBtn = drawer.locator('button[aria-label="Sell"]')
                    .or(drawer.getByRole('button', { name: /^sell$/i }));
                  await expect(drawerSellBtn.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
