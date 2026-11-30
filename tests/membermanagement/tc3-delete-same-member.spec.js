// @ts-check
const { test, expect } = require('@playwright/test');
const { MembersPage } = require('../../pages/MembersPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Delete Same Member Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of tests/edit-same-member.spec.js and drives
 * role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)         -> searches target member, scrolls to Action column, deletes member & verifies removal
 *   2. Manager (is different for all the branches)      -> verifies Delete member RBAC restriction in Action column
 *   3. Receptionist (is different for all the branches) -> verifies Delete member RBAC restriction in Action column
 *   4. Trainer (is different for all the branches)      -> verifies Delete member RBAC restriction in Action column
 */

/**
 * Generates a unique, strictly alphabetic member name (no numeric digits).
 * ScoreFit enforces pattern="[A-Za-z\s]*" on member names.
 *
 * @param {string} branchId
 * @param {string} roleLabel
 * @returns {string}
 */
function generateUniqueAlphabeticName(branchId, roleLabel) {
  const branchPrefix = branchId === 'main' ? 'Main' : (branchId === 'max-plan' ? 'Max' : 'Basic');
  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let alphaSuffix = '';
  let now = Date.now();
  while (now > 0 && alphaSuffix.length < 3) {
    alphaSuffix += letters[now % 26];
    now = Math.floor(now / 26);
  }
  for (let k = alphaSuffix.length; k < 5; k++) {
    alphaSuffix += letters[Math.floor(Math.random() * letters.length)];
  }
  const name = `${branchPrefix} ${roleLabel} Temp ${alphaSuffix}`;
  if (/\d/.test(name)) {
    throw new Error(`Generated member name "${name}" contains numeric digits.`);
  }
  return name;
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
  expect(rbac.allowedRoutes).toContain('/members');
  return { perm, rbac };
}

/**
 * Seeds a fresh inactive member (guaranteed no active subscription) so deletion never fails
 * on active-plan constraints and never leaves the branch directory empty.
 *
 * @param {import('@playwright/test').Page} page
 * @param {MembersPage} membersPage
 * @param {{ id: string, name: string }} branch
 * @param {string} roleLabel
 */
async function seedDeletableMember(page, membersPage, branch, roleLabel) {
  const seedName = generateUniqueAlphabeticName(branch.id, roleLabel);
  const seedPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

  await expect(membersPage.addMemberButton.first()).toBeVisible({ timeout: 15000 });
  try {
    await membersPage.addMemberButton.first().click({ timeout: 8000 });
  } catch {
    await membersPage.dismissBannerIfPresent(2000);
    await membersPage.addMemberButton.first().click({ timeout: 8000 });
  }

  const formVisible = await membersPage.inputName.first().isVisible().catch(() => false);
  if (!formVisible) {
    await membersPage.dismissBannerIfPresent(2000);
    await membersPage.addMemberButton.first().click({ timeout: 8000 });
  }

  await expect(membersPage.inputName.first()).toBeVisible({ timeout: 10000 });
  await membersPage.fillMemberDetails({ name: seedName, phone: seedPhone, gender: 'male' });
  await membersPage.submitMemberButton.first().click({ timeout: 10000 });
  await expect(membersPage.inputName.first()).toBeHidden({ timeout: 15000 });
  await membersPage.waitForAppReady();

  const notNow = membersPage.notNowButton.first();
  if (await notNow.waitFor({ state: 'visible', timeout: 2500 }).then(() => true).catch(() => false)) {
    await notNow.click({ timeout: 3000 }).catch(() => {});
    await membersPage.waitForAppReady();
  }

  return seedName;
}

/**
 * Searches for the target member explicitly in the Members search bar.
 * For deletion (`preferDeletable === true`), prefers an Inactive row (or seeds one when
 * fewer than 2 rows or no inactive row exists) so Active subscriptions do not block deletion.
 *
 * @param {import('@playwright/test').Page} page
 * @param {MembersPage} membersPage
 * @param {{ id: string, name: string }} branch
 * @param {string} roleLabel
 * @param {string} preferredName
 * @param {boolean} preferDeletable
 * @param {boolean} canSeedIfNeeded
 */
async function searchAndLocateTargetMember(
  page,
  membersPage,
  branch,
  roleLabel,
  preferredName,
  preferDeletable,
  canSeedIfNeeded
) {
  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });

  let nameToSearch = preferredName;

  if (!nameToSearch) {
    const rowCount = await membersPage.tableRows.count().catch(() => 0);

    if (preferDeletable) {
      const inactiveRow = membersPage.tableRows.filter({ hasText: /inactive/i }).first();
      const hasInactive = await inactiveRow.isVisible({ timeout: 3000 }).catch(() => false);

      if (hasInactive && rowCount >= 2) {
        const cellText = (await inactiveRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first().innerText().catch(() => '')) || '';
        nameToSearch = cellText.split('\n')[0].trim();
      } else if (canSeedIfNeeded) {
        nameToSearch = await seedDeletableMember(page, membersPage, branch, roleLabel);
      }
    } else {
      const firstRow = membersPage.tableRows.first();
      await expect(firstRow).toBeVisible({ timeout: 15000 });
      const cellText = (await firstRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first().innerText().catch(() => '')) || '';
      nameToSearch = cellText.split('\n')[0].trim();
    }
  }

  // Explicitly search the member name in the Members search bar
  await expect(membersPage.searchInput.first()).toBeVisible({ timeout: 10000 });
  await membersPage.searchInput.first().clear().catch(() => {});
  await membersPage.search(nameToSearch);
  await page.waitForTimeout(800);

  let matchedRow = membersPage.getRowByText(nameToSearch).first();
  if (!(await matchedRow.isVisible({ timeout: 5000 }).catch(() => false))) {
    await membersPage.searchInput.first().clear().catch(() => {});
    await page.keyboard.press('Enter').catch(() => {});
    await membersPage.waitForAppReady();
    await page.waitForTimeout(500);
    matchedRow = membersPage.tableRows.first();
    await expect(matchedRow).toBeVisible({ timeout: 15000 });
    const fallbackText = (await matchedRow.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first().innerText().catch(() => '')) || '';
    nameToSearch = fallbackText.split('\n')[0].trim();
    await membersPage.search(nameToSearch);
    await page.waitForTimeout(800);
    matchedRow = membersPage.getRowByText(nameToSearch).first();
  }

  await expect(matchedRow).toBeVisible({ timeout: 15000 });
  return { row: matchedRow, memberName: nameToSearch };
}

test.describe('Member Delete (Same Member)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      // Shared remaining member name across restricted roles within the same branch
      let sharedRestrictionMemberName = '';

      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canDeleteMember) {
            test(
              `Delete same member in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@member-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                let targetRow;
                let targetMemberName = '';

                await test.step(`1. Go to Members module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Search the same member in Members directory', async () => {
                  const resolved = await searchAndLocateTargetMember(
                    page,
                    membersPage,
                    branch,
                    branchRole.label,
                    '',
                    true,
                    perm.canAddMember
                  );
                  targetRow = resolved.row;
                  targetMemberName = resolved.memberName;
                });

                await test.step('3. Horizontal scroll to Action column and click Delete member button', async () => {
                  await membersPage.scrollTableRight();
                  await membersPage.openDeleteDialogForRow(targetRow);
                });

                await test.step('4. Confirm deletion checkbox and delete member', async () => {
                  await membersPage.confirmDeleteMember();
                });

                await test.step('5. Search deleted member and verify removal from directory', async () => {
                  await membersPage.searchInput.first().clear().catch(() => {});
                  await membersPage.search(targetMemberName);
                  await page.waitForTimeout(800);

                  const deletedRow = membersPage.getRowByText(targetMemberName).first();
                  await expect(deletedRow).toBeHidden({ timeout: 15000 });
                });
              }
            );
          } else {
            test(
              `Verify member delete restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@member-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(60000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canDeleteMember).toBe(false);
                if (branchRole.role === 'trainer') {
                  expect(rbac.hiddenSelectors).toContain('button:has-text("Sell")');
                } else {
                  expect(rbac.hiddenSelectors).toContain('button:has-text("Delete member")');
                }

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                let targetRow;

                await test.step(`1. Go to Members module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await membersPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/members/);
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Search the same member in Members directory', async () => {
                  const resolved = await searchAndLocateTargetMember(
                    page,
                    membersPage,
                    branch,
                    branchRole.label,
                    sharedRestrictionMemberName,
                    false,
                    false
                  );
                  targetRow = resolved.row;
                  sharedRestrictionMemberName = resolved.memberName;
                });

                await test.step(`3. Horizontal scroll to Action column and verify Delete member is hidden from ${branchRole.label}`, async () => {
                  await membersPage.scrollTableRight();

                  const directDeleteVisible = await membersPage.getDeleteButtonForRow(targetRow).first().isVisible({ timeout: 2000 }).catch(() => false);
                  expect(directDeleteVisible, `Direct Delete button must be hidden for ${branchRole.label} in ${branch.name}`).toBe(false);

                  const moreBtn = membersPage.getMoreButtonForRow(targetRow).first();
                  const isMoreVisible = await moreBtn.isVisible({ timeout: 2000 }).catch(() => false);
                  if (isMoreVisible) {
                    await moreBtn.click({ timeout: 3000 });
                    const deleteMenuItemVisible = await page.getByRole('menuitem', { name: /delete member|^delete$/i }).first().isVisible({ timeout: 2000 }).catch(() => false);
                    expect(deleteMenuItemVisible, `Delete member menu option must be hidden for ${branchRole.label} in ${branch.name}`).toBe(false);
                    await page.keyboard.press('Escape').catch(() => {});
                  }
                });
              }
            );
          }
        });
      }
    });
  }
});
