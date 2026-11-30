// @ts-check
const { test, expect } = require('@playwright/test');
const { MembersPage } = require('../../pages/MembersPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Edit Same Member Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of tests/create-1-member-each.spec.js and drives
 * role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)        -> edits same member's name, phone, gender & saves
 *   2. Manager (is different for all the branches)     -> edits same member's name, phone, gender & saves
 *   3. Receptionist (is different for all the branches)-> edits same member's name, phone, gender & saves
 *   4. Trainer (is different for all the branches)     -> verifies RBAC edit restriction (per permissions/rbac matrix)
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
  const name = `${branchPrefix} ${roleLabel} Edited ${alphaSuffix}`;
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
 * Searches for the target same member explicitly in the Members search bar.
 * If no shared member name is set yet (first role in branch), picks the first visible member's name,
 * seeds a member if the branch is empty and allowed, and executes a search for it.
 *
 * @param {import('@playwright/test').Page} page
 * @param {MembersPage} membersPage
 * @param {{ id: string, name: string }} branch
 * @param {string} roleLabel
 * @param {string} preferredName
 * @param {boolean} canSeedIfEmpty
 */
async function searchAndLocateTargetMember(page, membersPage, branch, roleLabel, preferredName, canSeedIfEmpty) {
  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });

  let nameToSearch = preferredName;

  if (!nameToSearch) {
    let firstRow = membersPage.tableRows.first();
    let hasRow = await firstRow.isVisible({ timeout: 5000 }).catch(() => false);

    if (!hasRow && canSeedIfEmpty) {
      const seedName = generateUniqueAlphabeticName(branch.id, roleLabel);
      const seedPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
      await membersPage.addMemberButton.first().click({ timeout: 8000 });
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
      firstRow = membersPage.getRowByText(seedName).first();
      hasRow = await firstRow.isVisible({ timeout: 10000 }).catch(() => false);
      nameToSearch = seedName;
    } else {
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
    // Clear search and fall back to first visible row if preferredName was modified outside this run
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

test.describe('Member Edit (Same Member)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      // Shared member name across sequential roles within the same branch
      let sharedMemberName = '';

      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canEditMember) {
            test(
              `Edit same member (name, phone, gender) in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@member-edit', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                let targetRow;
                let editDialog;
                const updatedName = generateUniqueAlphabeticName(branch.id, branchRole.label);
                const updatedPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
                let nextGender = 'female';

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
                    sharedMemberName,
                    perm.canAddMember
                  );
                  targetRow = resolved.row;
                });

                await test.step('3. Horizontal scroll to Action column and click Edit icon button', async () => {
                  await membersPage.scrollTableRight();
                  editDialog = await membersPage.openEditDialogForRow(targetRow);
                });

                await test.step('4. Edit name, phone, and gender', async () => {
                  const maleBtn = editDialog.locator('button[aria-label="Gender Male"]').first();
                  const isMalePressed = (await maleBtn.getAttribute('aria-pressed').catch(() => null)) === 'true';
                  nextGender = isMalePressed ? 'female' : 'male';

                  await membersPage.fillEditMemberDetails({
                    name: updatedName,
                    phone: updatedPhone,
                    gender: nextGender,
                  });

                  const selectedGenderBtn = nextGender === 'female'
                    ? editDialog.locator('button[aria-label="Gender Female"]').first()
                    : editDialog.locator('button[aria-label="Gender Male"]').first();
                  await expect(selectedGenderBtn).toHaveAttribute('aria-pressed', 'true');
                });

                await test.step('5. Click Save Changes and verify updated member persists', async () => {
                  await membersPage.clickSaveChanges();
                  await expect(editDialog).toBeHidden({ timeout: 15000 });
                  await membersPage.waitForAppReady();

                  await membersPage.searchInput.first().clear().catch(() => {});
                  await membersPage.search(updatedName);
                  await page.waitForTimeout(800);

                  const persistedRow = membersPage.getRowByText(updatedName).first();
                  await expect(persistedRow).toBeVisible({ timeout: 15000 });
                  await expect(persistedRow).toContainText(updatedPhone);

                  // Carry the updated name forward so subsequent roles in this branch edit the exact same member
                  sharedMemberName = updatedName;
                });
              }
            );
          } else {
            test(
              `Verify member edit restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@member-edit', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(60000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canEditMember).toBe(false);
                expect(rbac.hiddenSelectors).toContain('button:has-text("Sell")');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const membersPage = new MembersPage(page);
                const branchPage = new BranchPage(page);

                let targetRow;

                await test.step(`1. Go to Members module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await membersPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await membersPage.waitForAppReady();
                  await membersPage.dismissBannerIfPresent(2500);
                  await expect(membersPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Search the same member in Members directory', async () => {
                  const resolved = await searchAndLocateTargetMember(
                    page,
                    membersPage,
                    branch,
                    branchRole.label,
                    sharedMemberName,
                    false
                  );
                  targetRow = resolved.row;
                });

                await test.step(`3. Horizontal scroll to Action column and verify Edit icon is hidden from ${branchRole.label}`, async () => {
                  await membersPage.scrollTableRight();

                  const directEditVisible = await membersPage.getEditButtonForRow(targetRow).first().isVisible({ timeout: 2000 }).catch(() => false);
                  expect(directEditVisible, `Direct Edit button must be hidden for ${branchRole.label} in ${branch.name}`).toBe(false);

                  const moreBtn = membersPage.getMoreButtonForRow(targetRow).first();
                  const isMoreVisible = await moreBtn.isVisible({ timeout: 2000 }).catch(() => false);
                  if (isMoreVisible) {
                    await moreBtn.click({ timeout: 3000 });
                    const editMenuItemVisible = await page.getByRole('menuitem', { name: /^edit$/i }).first().isVisible({ timeout: 2000 }).catch(() => false);
                    expect(editMenuItemVisible, `Edit menu option must be hidden for ${branchRole.label} in ${branch.name}`).toBe(false);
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
