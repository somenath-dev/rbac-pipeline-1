// @ts-check
const { test, expect } = require('@playwright/test');
const { LeadPage } = require('../../pages/LeadPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Lead Creation & Full Edit Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the exact architecture of tc1-tc5 in tests/membermanagement/ and drives
 * role capabilities from tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)         -> creates lead, opens lead dialog, clicks Edit in Bottom Action Bar, edits all details & saves
 *   2. Manager (is different for all the branches)      -> creates lead, opens lead dialog, clicks Edit in Bottom Action Bar, edits all details & saves
 *   3. Receptionist (is different for all the branches) -> creates lead, opens lead dialog, clicks Edit in Bottom Action Bar, edits all details & saves
 *   4. Trainer (is different for all the branches)      -> verifies /leads route & UI restriction (canAccessLeads: false)
 */

/**
 * Generates unique, strictly alphabetic lead names for Create & Edit steps.
 *
 * @param {string} branchId
 * @param {string} roleLabel
 * @param {string} stageTag
 */
function generateLeadNames(branchId, roleLabel, stageTag) {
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
  return {
    initialName: `Lead ${branchPrefix} ${roleLabel} ${stageTag} ${suffix}`,
    updatedName: `Lead ${branchPrefix} ${roleLabel} Edited ${suffix}`,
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

test.describe('Lead Management (Create Lead & Edit All Details)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canAccessLeads) {
            test(
              `Create lead, open dialog, edit all details from Bottom Action Bar and save in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@leads', '@lead-create-edit', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessLeads).toBe(true);
                expect(rbac.allowedRoutes).toContain('/leads');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const leadPage = new LeadPage(page);
                const branchPage = new BranchPage(page);

                const { initialName, updatedName } = generateLeadNames(branch.id, branchRole.label, 'Init');
                const initialPhone = `98${Math.floor(10000000 + Math.random() * 90000000)}`;
                const updatedPhone = `97${Math.floor(10000000 + Math.random() * 90000000)}`;
                const updatedEmail = `lead.${branchRole.role}.${Date.now()}@example.com`;

                await test.step(`1. Go to Leads module as ${branchRole.label} and verify ${branch.name}`, async () => {
                  await leadPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  await leadPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/leads/);
                  await leadPage.dismissBannerIfPresent(2500);
                  await expect(leadPage.dataGrid.first()).toBeVisible({ timeout: 15000 });
                  await expect(leadPage.newLeadButton.first()).toBeVisible({ timeout: 10000 });
                });

                await test.step(`2. Create a new lead "${initialName}"`, async () => {
                  await leadPage.createLead({
                    name: initialName,
                    phone: initialPhone,
                    email: `init.${Date.now()}@example.com`,
                    city: 'Kolkata',
                    notes: 'Initial lead inquiry created by automated RBAC suite',
                  });

                  await leadPage.clearSearch();
                  await leadPage.search(initialName);
                  const createdRow = leadPage.getRowByText(initialName).first();
                  await expect(createdRow).toBeVisible({ timeout: 15000 });
                  await expect(createdRow).toContainText(initialPhone);
                });

                await test.step('3. Open same lead dialog and assert Detail Header (name & phone)', async () => {
                  const createdRow = leadPage.getRowByText(initialName).first();
                  await leadPage.openLeadDetails(createdRow);
                  await leadPage.expectDetailHeader(initialName, initialPhone);
                });

                await test.step('4. Click Edit in Bottom Action Bar, edit all details of same lead, and save changes (Update Lead)', async () => {
                  await leadPage.openEditFromBottomActionBar();
                  await leadPage.fillLeadDetails({
                    name: updatedName,
                    phone: updatedPhone,
                    email: updatedEmail,
                    gender: /^Female$/i,
                    age: '29',
                    source: /^Website$/i,
                    interestedIn: /^Personal Training$/i,
                    preferredTime: /Morning/i,
                    pickFollowUpDate: true,
                    assignedToIndex: 0,
                    area: 'Salt Lake Sector V',
                    city: 'Kolkata',
                    notes: 'Updated all lead fields from Bottom Action Bar Edit modal',
                    stage: /^Contacted$/i,
                    priority: /^Hot$/i,
                  });

                  await leadPage.saveLeadChanges();
                });

                await test.step('5. Assert updated Detail Header (name & phone) in lead dialog and Leads table', async () => {
                  await leadPage.expectDetailHeader(updatedName, updatedPhone);

                  await leadPage.closeLeadDetails();
                  await leadPage.search(updatedName);
                  const updatedRow = leadPage.getRowByText(updatedName).first();
                  await expect(updatedRow).toBeVisible({ timeout: 15000 });
                  await expect(updatedRow).toContainText(updatedPhone);
                });
              }
            );
          } else {
            test(
              `Verify Leads access restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@leads', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(60000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessLeads).toBe(false);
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
