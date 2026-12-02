// @ts-check
const { test, expect } = require('@playwright/test');
const { LeadPage } = require('../../pages/LeadPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Lead Deletion Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of tc3-delete-same-member.spec.js & tc6-create-lead.spec.js
 * and drives role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)         -> creates/locates lead, verifies Detail Header, deletes lead & confirms removal
 *   2. Manager (is different for all the branches)      -> verifies Delete lead restrictions in row menu & Bottom Action Bar
 *   3. Receptionist (is different for all the branches) -> verifies Delete lead restrictions in row menu & Bottom Action Bar
 *   4. Trainer (is different for all the branches)      -> verifies /leads route & UI restriction (canAccessLeads: false)
 */

/**
 * Generates a unique, strictly alphabetic lead name so no numeric validation or casing issue occurs.
 * @param {string} branchId
 * @param {string} roleLabel
 * @param {string} tag
 */
function generateAlphabeticLeadName(branchId, roleLabel, tag) {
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
  return `Lead ${branchPrefix} ${roleLabel} ${tag} ${suffix}`;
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
 * Ensures a target lead row exists and locates it explicitly via search.
 * Seeds a lead when the directory is empty and role can access Leads.
 *
 * @param {LeadPage} leadPage
 * @param {string} branchId
 * @param {string} roleLabel
 * @param {string} preferredName
 */
async function searchAndLocateLead(leadPage, branchId, roleLabel, preferredName) {
  await expect(leadPage.dataGrid.first()).toBeVisible({ timeout: 15000 });

  let leadName = preferredName;
  let leadPhone = '';

  if (!leadName) {
    const firstRow = leadPage.tableRows.first();
    const hasRow = await firstRow.isVisible({ timeout: 4000 }).catch(() => false);
    if (hasRow) {
      const cellText = (await firstRow.locator('[role="gridcell"]').first().innerText().catch(() => '')) || '';
      const lines = cellText.split('\n').map((s) => s.trim()).filter(Boolean);
      leadName = lines[0] || '';
      leadPhone = lines.find((l) => /\+?\d{6,}/.test(l)) || '';
    } else {
      leadName = generateAlphabeticLeadName(branchId, roleLabel, 'Keep');
      leadPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
      await leadPage.createLead({
        name: leadName,
        phone: leadPhone,
        email: `lead.keep.${Date.now()}@example.com`,
        city: 'Kolkata',
        notes: 'Reference lead seeded for RBAC restriction check',
      });
    }
  }

  await leadPage.clearSearch();
  await leadPage.search(leadName);

  let row = leadPage.getRowByText(leadName).first();
  if (!(await row.isVisible({ timeout: 5000 }).catch(() => false))) {
    await leadPage.clearSearch();
    const fallbackRow = leadPage.tableRows.first();
    await expect(fallbackRow).toBeVisible({ timeout: 15000 });
    const fallbackText = (await fallbackRow.locator('[role="gridcell"]').first().innerText().catch(() => '')) || '';
    const lines = fallbackText.split('\n').map((s) => s.trim()).filter(Boolean);
    leadName = lines[0] || '';
    leadPhone = lines.find((l) => /\+?\d{6,}/.test(l)) || '';
    await leadPage.search(leadName);
    row = leadPage.getRowByText(leadName).first();
  }

  await expect(row).toBeVisible({ timeout: 15000 });
  if (!leadPhone) {
    const rowText = (await row.locator('[role="gridcell"]').first().innerText().catch(() => '')) || '';
    const phoneMatch = rowText.match(/\+?\d{10,13}/);
    leadPhone = phoneMatch ? phoneMatch[0] : '';
  }

  return { row, leadName, leadPhone };
}

test.describe('Lead Deletion (Same Lead & RBAC Restrictions)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      // Shared remaining lead across restricted roles (Manager & Receptionist) in this branch
      let sharedRestrictionLeadName = '';

      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canDeleteLead) {
            test(
              `Create and delete same lead in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@leads', '@lead-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessLeads).toBe(true);
                expect(perm.canDeleteLead).toBe(true);
                expect(rbac.allowedRoutes).toContain('/leads');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const leadPage = new LeadPage(page);
                const branchPage = new BranchPage(page);

                const targetLeadName = generateAlphabeticLeadName(branch.id, branchRole.label, 'Del');
                const targetLeadPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;

                await test.step(`1. Go to Leads module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await leadPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await leadPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/leads/);
                  await leadPage.dismissBannerIfPresent(2500);
                  await expect(leadPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(leadPage.newLeadButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Ensure branch has a reference lead and create target lead "${targetLeadName}" to delete`, async () => {
                  const existingCount = await leadPage.tableRows.count().catch(() => 0);
                  if (existingCount === 0) {
                    const keepLead = await searchAndLocateLead(leadPage, branch.id, branchRole.label, '');
                    sharedRestrictionLeadName = keepLead.leadName;
                  }

                  await leadPage.createLead({
                    name: targetLeadName,
                    phone: targetLeadPhone,
                    email: `lead.del.${Date.now()}@example.com`,
                    city: 'Kolkata',
                    notes: 'Lead created for deletion test',
                  });

                  await leadPage.clearSearch();
                  await leadPage.search(targetLeadName);
                  const targetRow = leadPage.getRowByText(targetLeadName).first();
                  await expect(targetRow).toBeVisible({ timeout: 15000 });
                  await expect(targetRow).toContainText(targetLeadPhone);
                });

                await test.step('3. Open target lead dialog, assert Detail Header (name & phone), and delete same lead', async () => {
                  const targetRow = leadPage.getRowByText(targetLeadName).first();
                  await leadPage.openLeadDetails(targetRow);
                  await leadPage.expectDetailHeader(targetLeadName, targetLeadPhone);
                  await leadPage.deleteLeadFromDetailsDrawer();
                });

                await test.step('4. Search deleted lead and verify removal from Leads directory', async () => {
                  await leadPage.search(targetLeadName);
                  const deletedRow = leadPage.getRowByText(targetLeadName).first();
                  await expect(deletedRow).toBeHidden({ timeout: 15000 });
                });
              }
            );
          } else if (perm.canAccessLeads) {
            test(
              `Verify Delete Lead restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@leads', '@lead-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessLeads).toBe(true);
                expect(perm.canDeleteLead).toBe(false);
                expect(rbac.allowedRoutes).toContain('/leads');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const leadPage = new LeadPage(page);
                const branchPage = new BranchPage(page);

                let resolved;
                await test.step(`1. Go to Leads module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await leadPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await leadPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/leads/);
                  await leadPage.dismissBannerIfPresent(2500);
                  await expect(leadPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                });

                await test.step('2. Search same lead and verify Delete lead option is hidden in row menu', async () => {
                  resolved = await searchAndLocateLead(
                    leadPage,
                    branch.id,
                    branchRole.label,
                    sharedRestrictionLeadName
                  );
                  sharedRestrictionLeadName = resolved.leadName;

                  const moreBtn = resolved.row.locator('button[aria-label="more"]').first();
                  if (await moreBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
                    await moreBtn.click({ timeout: 3000 });
                    const deleteMenuVisible = await leadPage.menuItemDelete
                      .first()
                      .isVisible({ timeout: 2000 })
                      .catch(() => false);
                    expect(
                      deleteMenuVisible,
                      `Delete lead menu item must be hidden for ${branchRole.label} in ${branch.name}`
                    ).toBe(false);
                    await page.keyboard.press('Escape').catch(() => {});
                  }
                });

                await test.step(`3. Open same lead dialog and verify Delete buttons are hidden from ${branchRole.label}`, async () => {
                  await leadPage.openLeadDetails(resolved.row);
                  await leadPage.expectDetailHeader(resolved.leadName, resolved.leadPhone);

                  const headerDeleteVisible = await leadPage.headerDeleteButton
                    .first()
                    .isVisible({ timeout: 2000 })
                    .catch(() => false);
                  expect(
                    headerDeleteVisible,
                    `Header Delete lead button must be hidden for ${branchRole.label} in ${branch.name}`
                  ).toBe(false);

                  const bottomDeleteVisible = await leadPage.bottomDeleteButton
                    .first()
                    .isVisible({ timeout: 2000 })
                    .catch(() => false);
                  expect(
                    bottomDeleteVisible,
                    `Bottom Action Bar Delete button must be hidden for ${branchRole.label} in ${branch.name}`
                  ).toBe(false);
                });
              }
            );
          } else {
            test(
              `Verify Leads & Delete Lead restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@leads', '@lead-delete', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(60000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessLeads).toBe(false);
                expect(perm.canDeleteLead).toBe(false);
                expect(rbac.deniedRoutes).toContain('/leads');
                expect(rbac.hiddenSelectors).toContain('a[href*="/leads"]');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const leadPage = new LeadPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Verify ${branch.name} and confirm Leads nav item is hidden for ${branchRole.label}`, async () => {
                  await leadPage.navigate('/dashboard');
                  await branchPage.ensureBranch(branch.name);
                  await leadPage.dismissBannerIfPresent(2500);
                  await expect(page.locator('a[href*="/leads"]')).toBeHidden({ timeout: 5000 });
                  await expect(page.locator('nav, aside').getByText(/^leads$/i)).toBeHidden({ timeout: 5000 });
                });

                await test.step(`2. Attempt direct /leads access and verify RBAC block for ${branchRole.label}`, async () => {
                  await leadPage.goto();
                  await expect(page).toHaveURL(/.*\/(unauthorized|dashboard)/i, { timeout: 10000 });
                  await expect(leadPage.newLeadButton.first()).toBeHidden({ timeout: 5000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
