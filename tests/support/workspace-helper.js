// @ts-check
const { test, expect } = require('@playwright/test');
const { BasePage } = require('../../pages/BasePage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { ProductCatalogPage, SuppliersPage } = require('../../pages/ProductsPage.js');
const { BRANCHES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession, renewSessionIfExpired } = require('./auth-helper.js');

/** @param {string} branchId */
const getBranch = (branchId) => {
  const branch = BRANCHES.find((b) => b.id === branchId);
  if (!branch) throw new Error(`Unknown branch: ${branchId}`);
  return branch;
};

/**
 * Permission flags and routes for a role.
 * @param {string} role
 */
function getRolePolicy(role) {
  const perm = PERMISSIONS.find((p) => p.role === role);
  const rbac = RBAC_MATRIX[role];
  if (!perm || !rbac) throw new Error(`Missing RBAC matrix configuration for role: ${role}`);
  return { perm, rbac };
}

/**
 * Sign in as a role, open a page and make sure the right branch is active.
 * @param {{ page: import('@playwright/test').Page, context: import('@playwright/test').BrowserContext, baseURL?: string }} fixtures
 * @param {{ role: string, branchId: string, path: string }} target
 */
async function openAs({ page, context, baseURL }, { role, branchId, path }) {
  const branch = getBranch(branchId);
  const authBranchId = role === 'admin' ? 'main' : branch.id;
  const base = new BasePage(page);

  await authenticateSession(page, context, /** @type {any} */ (role), authBranchId, baseURL);
  await base.navigate(path);
  if (await renewSessionIfExpired(page, context, role, authBranchId, baseURL)) {
    await base.navigate(path);
  }
  await base.dismissBannerIfPresent(2000);
  await new BranchPage(page).ensureBranch(branch.name);
  if (new URL(page.url()).pathname === '/') {
    await base.navigate(path);
  }
}

/**
 * Assert that opening a route is refused.
 * @param {import('@playwright/test').Page} page
 * @param {string} path
 */
async function expectRouteBlocked(page, path) {
  await page.goto(path);
  await expect(page, `${path} should be blocked`).toHaveURL(/\/unauthorized/, { timeout: 15000 });
  await expect(page.getByRole('heading', { name: /you don.t have access to this page/i })).toBeVisible();
}

/**
 * Assert that a route opens and is not refused.
 * @param {import('@playwright/test').Page} page
 * @param {string} path
 * @param {import('@playwright/test').Locator} landmark something that only this page shows
 * @param {RegExp} [finalUrl] when the route redirects
 */
async function expectRouteOpen(page, path, landmark, finalUrl) {
  await page.goto(path);
  await expect(landmark, `${path} should open`).toBeVisible({ timeout: 20000 });
  await expect(page).toHaveURL(finalUrl || new RegExp(`${path}$`));
}

/**
 * Unique name for throwaway data. Everything the tests create starts with "QA-".
 * @param {string} kind
 */
function qaName(kind) {
  return `QA-${kind}-${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`;
}

/**
 * Run a check that is known to fail because of a confirmed defect. The test is reported as "expected to fail".
 * When the defect is fixed the test turns red, which is the signal to remove this call.
 * Problems before this call still fail the test in the normal way.
 * @param {string} description
 * @param {() => Promise<void>} assertion
 */
async function runKnownDefect(description, assertion) {
  test.info().annotations.push({ type: 'known-defect', description });
  test.fail(true, `Known defect: ${description}`);
  await assertion();
}

/**
 * Delete throwaway records as Admin. Only names starting with "QA-" are accepted.
 * @param {{ browser: import('@playwright/test').Browser, baseURL?: string }} fixtures
 * @param {string} branchId
 * @param {{ products?: string[], categories?: string[], brands?: string[], suppliers?: string[] }} records
 */
async function deleteQaRecords({ browser, baseURL }, branchId, records) {
  const all = Object.values(records).flat();
  if (all.length === 0) return;
  const unsafe = all.filter((name) => !name.startsWith('QA-'));
  if (unsafe.length) throw new Error(`Refusing to delete records that are not test data: ${unsafe.join(', ')}`);

  const context = await browser.newContext({ baseURL });
  try {
    const page = await context.newPage();
    const catalog = new ProductCatalogPage(page);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId, path: catalog.url });
    await expect(catalog.addProductButton).toBeVisible({ timeout: 20000 });

    for (const list of /** @type {const} */ (['products', 'categories', 'brands'])) {
      if (!records[list]?.length) continue;
      await catalog.openList(list);
      await page.waitForTimeout(1500);
      for (const name of records[list]) {
        while (await catalog.getRow(name).count()) {
          await catalog.getDeleteButtonForRow(name).click();
          await expect(catalog.deleteConfirmDialog).toContainText(name);
          const matches = catalog.tableRows.filter({ hasText: name });
          const before = await matches.count();
          await catalog.confirmDeleteButton.click();
          await expect(matches).toHaveCount(before - 1, { timeout: 10000 });
        }
      }
    }
    if (records.suppliers?.length) {
      const suppliers = new SuppliersPage(page);
      await suppliers.goto();
      await expect(suppliers.addSupplierButton).toBeVisible({ timeout: 20000 });
      await page.waitForTimeout(1500);
      for (const name of records.suppliers) {
        if (await suppliers.getRow(name).count()) await suppliers.deleteSupplier(name);
      }
    }
  } finally {
    await context.close();
  }
}

module.exports = {
  deleteQaRecords,
  expectRouteBlocked,
  expectRouteOpen,
  getRolePolicy,
  openAs,
  qaName,
  runKnownDefect,
};
