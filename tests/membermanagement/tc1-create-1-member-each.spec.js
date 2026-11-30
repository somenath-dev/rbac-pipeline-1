// @ts-check
const { test, expect } = require('@playwright/test');
const { MembersPage } = require('../../pages/MembersPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES } = require('../data/permissions-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Member Creation Test Suite (1 Member).
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)
 *   2. Manager (is different for all the branches)
 *   3. Receptionist (is different for all the branches)
 *   4. Trainer (is different for all the branches)
 *
 * Configurable member count via environment variable: MEMBER_COUNT (defaults to 1)
 */
const MEMBER_COUNT = parseInt(process.env.MEMBER_COUNT || '1', 10);
const MEMBER_LABEL = MEMBER_COUNT === 1 ? 'member' : 'members';

/**
 * Ordinal word representations to avoid any numeric digits in member names.
 */
const WORD_NUMBERS = [
  'First', 'Second', 'Third', 'Fourth', 'Fifth', 'Sixth', 'Seventh', 'Eighth', 'Ninth', 'Tenth',
  'Eleventh', 'Twelfth', 'Thirteenth', 'Fourteenth', 'Fifteenth', 'Sixteenth', 'Seventeenth', 'Eighteenth', 'Nineteenth', 'Twentieth',
  'TwentyFirst', 'TwentySecond', 'TwentyThird', 'TwentyFourth', 'TwentyFifth', 'TwentySixth', 'TwentySeventh', 'TwentyEighth', 'TwentyNinth', 'Thirtieth',
  'ThirtyFirst', 'ThirtySecond', 'ThirtyThird', 'ThirtyFourth', 'ThirtyFifth', 'ThirtySixth', 'ThirtySeventh', 'ThirtyEighth', 'ThirtyNinth', 'Fortieth',
  'FortyFirst', 'FortySecond', 'FortyThird', 'FortyFourth', 'FortyFifth', 'FortySixth', 'FortySeventh', 'FortyEighth', 'FortyNinth', 'Fiftieth'
];

/**
 * Generates a unique, strictly alphabetic member name (no numeric digits).
 * Matches UI validation rules: only strings/letters and spaces allowed.
 *
 * @param {string} branchId - 'main' | 'max-plan' | 'basic-plan'
 * @param {string} roleName - 'Admin' | 'Manager' | 'Receptionist'
 * @param {number} index - 1-based index (e.g. 1, 2, ...)
 * @returns {string} Pure alphabetic unique name
 */
function generateUniqueMemberName(branchId, roleName, index) {
  const branchPrefix = branchId === 'main' ? 'Main' : (branchId === 'max-plan' ? 'Max' : 'Basic');
  const indexWord = WORD_NUMBERS[index - 1] || 'Member';

  const letters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  let alphaSuffix = '';
  let now = Date.now() + index;
  while (now > 0 && alphaSuffix.length < 3) {
    alphaSuffix += letters[now % 26];
    now = Math.floor(now / 26);
  }
  for (let k = alphaSuffix.length; k < 5; k++) {
    alphaSuffix += letters[Math.floor(Math.random() * letters.length)];
  }

  const name = `${branchPrefix} ${roleName} ${indexWord} ${alphaSuffix}`;

  if (/\d/.test(name)) {
    throw new Error(`Generated member name "${name}" contains numeric digits, which violates form validation.`);
  }

  return name;
}

/**
 * Shared flow for navigating to /members, verifying/enforcing active branch, and creating members via UI.
 *
 * @param {import('@playwright/test').Page} page
 * @param {import('@playwright/test').BrowserContext} context
 * @param {{ id: string, name: string }} branch
 * @param {'admin' | 'manager' | 'receptionist'} roleKey
 * @param {'Admin' | 'Manager' | 'Receptionist'} roleLabel
 * @param {string | undefined} baseURL
 */
async function runMemberCreationForRole(page, context, branch, roleKey, roleLabel, baseURL) {
  const authBranchId = roleKey === 'admin' ? 'main' : branch.id;
  await authenticateSession(page, context, roleKey, authBranchId, baseURL);

  const membersPage = new MembersPage(page);
  const branchPage = new BranchPage(page);

  await test.step(`1. Navigate to /members as ${roleLabel} and verify ${branch.name}`, async () => {
    await membersPage.goto();
    await branchPage.ensureBranch(branch.name);
    await membersPage.waitForAppReady();
    await expect(page).toHaveURL(/.*\/members/);

    // Dismiss any async trial/promo modal ("Got it" / "Later") that appears after route mount
    await membersPage.dismissBannerIfPresent(2500);
    await expect(membersPage.addMemberButton.first()).toBeVisible({ timeout: 15000 });
  });

  await test.step(`2. Create ${MEMBER_COUNT} new ${MEMBER_LABEL} sequentially via UI`, async () => {
    let successCount = 0;

    for (let i = 1; i <= MEMBER_COUNT; i++) {
      const memberName = generateUniqueMemberName(branch.id, roleLabel, i);
      const memberPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

      await test.step(`[${i}/${MEMBER_COUNT}] Add Member: ${memberName}`, async () => {
        await expect(membersPage.addMemberButton.first()).toBeVisible({ timeout: 15000 });

        try {
          await membersPage.addMemberButton.first().click({ timeout: 8000 });
        } catch {
          // If a late modal intercepted the click, dismiss it and retry opening the form
          await membersPage.dismissBannerIfPresent(2000);
          await membersPage.addMemberButton.first().click({ timeout: 8000 });
        }

        const formVisible = await membersPage.inputName.first().isVisible().catch(() => false);
        if (!formVisible) {
          await membersPage.inputName.first().waitFor({ state: 'visible', timeout: 10000 }).catch(async () => {
            await membersPage.dismissBannerIfPresent(1500);
            await membersPage.addMemberButton.first().click({ timeout: 5000 });
          });
        }

        await expect(membersPage.inputName.first()).toBeVisible({ timeout: 10000 });
        await membersPage.fillMemberDetails({
          name: memberName,
          phone: memberPhone,
          gender: i % 2 === 0 ? 'female' : 'male',
        });

        await expect(membersPage.submitMemberButton.first()).toBeVisible({ timeout: 5000 });
        await membersPage.submitMemberButton.first().click({ timeout: 10000 });
        await expect(membersPage.inputName.first()).toBeHidden({ timeout: 15000 });
        await membersPage.waitForAppReady();

        const notNowVisible = await membersPage.notNowButton.first()
          .waitFor({ state: 'visible', timeout: 3000 })
          .then(() => true)
          .catch(() => false);
        if (notNowVisible) {
          await membersPage.notNowButton.first().click({ timeout: 3000 }).catch(() => {});
          await membersPage.waitForAppReady();
        }

        successCount++;
      });
    }

    expect(successCount).toBe(MEMBER_COUNT);
  });
}

test.describe(`Member Creation (${MEMBER_COUNT} ${MEMBER_COUNT === 1 ? 'Member' : 'Members'})`, () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      // -----------------------------------------------------------------------
      // Role 1: Admin (is common all branch)
      // -----------------------------------------------------------------------
      test.describe('Admin (is common all branch)', () => {
        test(
          `Create ${MEMBER_COUNT} new ${MEMBER_LABEL} in ${branch.name} as Admin`,
          { tag: ['@admin', '@members', `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(180000);
            await runMemberCreationForRole(page, context, branch, 'admin', 'Admin', baseURL);
          }
        );
      });

      // -----------------------------------------------------------------------
      // Role 2: Manager (is different for all the branches)
      // -----------------------------------------------------------------------
      test.describe('Manager (is different for all the branches)', () => {
        test(
          `Create ${MEMBER_COUNT} new ${MEMBER_LABEL} in ${branch.name} as Manager`,
          { tag: ['@manager', '@members', `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(180000);
            await runMemberCreationForRole(page, context, branch, 'manager', 'Manager', baseURL);
          }
        );
      });

      // -----------------------------------------------------------------------
      // Role 3: Receptionist (is different for all the branches)
      // -----------------------------------------------------------------------
      test.describe('Receptionist (is different for all the branches)', () => {
        test(
          `Create ${MEMBER_COUNT} new ${MEMBER_LABEL} in ${branch.name} as Receptionist`,
          { tag: ['@receptionist', '@members', `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(180000);
            await runMemberCreationForRole(page, context, branch, 'receptionist', 'Receptionist', baseURL);
          }
        );
      });

      // -----------------------------------------------------------------------
      // Role 4: Trainer (is different for all the branches)
      // -----------------------------------------------------------------------
      test.describe('Trainer (is different for all the branches)', () => {
        test(
          `Verify member creation restriction in ${branch.name} for Trainer`,
          { tag: ['@trainer', '@rbac-restriction', `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(60000);

            await authenticateSession(page, context, 'trainer', branch.id, baseURL);

            const membersPage = new MembersPage(page);
            const branchPage = new BranchPage(page);

            await test.step(`1. Navigate to /members as Trainer and verify ${branch.name}`, async () => {
              await membersPage.goto();
              await branchPage.ensureBranch(branch.name);
              await membersPage.waitForAppReady();
            });

            await test.step('2. Verify "+ Add Member" button is hidden from Trainer', async () => {
              const addBtn = membersPage.addMemberButton.first();
              const isAddVisible = await addBtn.isVisible({ timeout: 5000 }).catch(() => false);
              expect(isAddVisible, `Add Member button must be hidden for Trainer in ${branch.name}`).toBe(false);
            });

            await test.step('3. Verify direct navigation to /members/new is blocked', async () => {
              await page.goto('/members/new');
              await membersPage.waitForAppReady();
              await expect(page, `Trainer must not remain on /members/new in ${branch.name}`).not.toHaveURL(/\/members\/new$/, { timeout: 15000 });
            });
          }
        );
      });
    });
  }
});
