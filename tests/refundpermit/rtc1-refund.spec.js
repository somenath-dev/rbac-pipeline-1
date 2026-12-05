// @ts-check
const { test, expect } = require('@playwright/test');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');
const { MembersPage } = require('../../pages/MembersPage.js');
const { SalesPage } = require('../../pages/SalesPage.js');
const { BranchPage } = require('../../pages/BranchPage.js');
const { BRANCHES, BRANCH_ROLES, PERMISSIONS } = require('../data/permissions-matrix.js');
const { RBAC_MATRIX } = require('../data/rbac-matrix.js');
const { authenticateSession } = require('../support/auth-helper.js');

/**
 * Refund / Correct Sale Test Suite across Multi-Branch & Multi-Role RBAC Architecture.
 * Follows the repository RBAC suite architecture driven by
 * tests/data/permissions-matrix.js & tests/data/rbac-matrix.js.
 *
 * Route: /payments-workspace/payments (Payments section -> All filter table)
 * Flow:  Order #<num> -> Order summary dialog -> More actions (three-dot menu) -> Correct sale -> Confirm correction
 *
 * Structure in UI Mode:
 * - 3 Branches: Main Branch, max branch, basic branch
 * - 4 Roles per Branch:
 *   1. Admin (is common all branch)                  -> opens Completed order # from Payments All table, triggers Correct sale -> Confirm correction, verifies Order refunded & reversal entry
 *   2. Manager (is different for all the branches)   -> opens order # in Payments All table, opens Order summary three-dot menu, verifies Correct sale is hidden
 *   3. Receptionist (is different for all branches)  -> opens order # in Payments All table, opens Order summary three-dot menu, verifies Correct sale is hidden
 *   4. Trainer (is different for all the branches)   -> verifies Payments nav item & /payments-workspace/payments route are blocked (/unauthorized)
 */

/**
 * Escapes special regex characters for safe substring matching.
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
 * Ensures we are on the Payments section with the "All" method filter active,
 * falling back to "All time" range if "This month" is empty.
 * @param {PaymentsPage} paymentsPage
 */
async function openPaymentsAllTable(paymentsPage) {
  if (await paymentsPage.paymentsViewButton.first().isVisible({ timeout: 2000 }).catch(() => false)) {
    await paymentsPage.paymentsViewButton.first().click();
  }
  if (await paymentsPage.allMethodFilter.first().isVisible({ timeout: 3000 }).catch(() => false)) {
    await paymentsPage.filterByMethod('all');
  }
  await paymentsPage.clearSearch();

  if ((await paymentsPage.dataRows.count().catch(() => 0)) === 0) {
    if (await paymentsPage.allTimeRangeFilter.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await paymentsPage.filterByRange('all_time');
    }
  }
}

/**
 * Inspects visible rows in the Payments DataGrid and finds an eligible row:
 * - When `requireRefundable` is true, ignores negative (`-₹`) reversal rows and already-reversed order IDs.
 * @param {PaymentsPage} paymentsPage
 * @param {boolean} requireRefundable
 */
async function pickPaymentOrderRow(paymentsPage, requireRefundable) {
  const rows = paymentsPage.dataRows;
  const count = await rows.count();
  if (count === 0) return null;

  const rowSnapshots = [];
  const reversedOrderIds = new Set();

  for (let i = 0; i < count; i++) {
    const r = rows.nth(i);
    const rowText = ((await r.innerText().catch(() => '')) || '').replace(/\s+/g, ' ').trim();
    const orderBtn = r.locator('button[aria-label^="ORD"], button:has-text("#")').first();
    const hasOrderBtn = await orderBtn.isVisible({ timeout: 500 }).catch(() => false);
    const orderAria = hasOrderBtn ? ((await orderBtn.getAttribute('aria-label')) || '').trim() : '';
    const orderLabel = hasOrderBtn ? ((await orderBtn.innerText().catch(() => '')) || '').trim() : '';
    const isReversal = /-₹/.test(rowText);
    const isCompleted = /\bCompleted\b/i.test(rowText);

    if (isReversal && orderAria) {
      reversedOrderIds.add(orderAria);
    }

    rowSnapshots.push({
      index: i,
      row: r,
      rowText,
      orderAria,
      orderLabel,
      hasOrderBtn,
      isReversal,
      isCompleted,
    });
  }

  let eligible = rowSnapshots.filter((item) => item.hasOrderBtn && !item.isReversal && item.isCompleted && !reversedOrderIds.has(item.orderAria));
  if (eligible.length === 0 && !requireRefundable) {
    eligible = rowSnapshots.filter((item) => item.hasOrderBtn);
  }
  if (eligible.length === 0) return null;

  const automatedFirst = eligible.find((item) => /Main|Max|Basic|Member|Test|Ytfjs|Xipsm/i.test(item.rowText));
  const chosen = automatedFirst || eligible[0];

  const customerCellText = ((await chosen.row.locator('[role="gridcell"]').first().innerText().catch(() => '')) || '').trim();
  const customerName = (customerCellText.split('\n').map((s) => s.trim()).filter(Boolean)[0]) || '';

  return {
    row: chosen.row,
    orderAria: chosen.orderAria,
    orderLabel: chosen.orderLabel,
    customerName,
  };
}

/**
 * Seeds a quick membership sale on /members when a branch has zero refundable completed orders
 * (for example, when max branch has no payments yet), then navigates back to Payments -> All.
 */
async function seedCompletedOrderForBranch(page, branchName, roleLabel) {
  const membersPage = new MembersPage(page);
  const salesPage = new SalesPage(page);
  const branchPage = new BranchPage(page);

  await membersPage.goto();
  await branchPage.ensureBranch(branchName);
  if (new URL(page.url()).pathname !== '/members') {
    await membersPage.goto();
  }
  await membersPage.waitForAppReady();
  await membersPage.dismissBannerIfPresent(2000);
  await expect(membersPage.tableRows.first()).toBeVisible({ timeout: 15000 });

  const autoRow = membersPage.tableRows.filter({ hasText: /Main|Max|Basic|Member|Test/i }).first();
  const memberRow = (await autoRow.isVisible({ timeout: 2000 }).catch(() => false))
    ? autoRow
    : membersPage.tableRows.first();

  await membersPage.openSellDialogForRow(memberRow);
  await salesPage.sellMembershipInPos({
    startDateMode: 'auto',
    paymentStatus: 'Full paid',
    paymentMethod: 'Cash',
    notes: `Seeded completed sale for ${roleLabel} refund test in ${branchName}`,
    finishAfterReceipt: true,
  });
}

test.describe('Payments Refund / Correct Sale (Across Branches & Roles)', () => {
  for (const branch of BRANCHES) {
    test.describe(`${branch.name}`, () => {
      for (const branchRole of BRANCH_ROLES) {
        const describeTitle = branchRole.isCommon
          ? `${branchRole.label} (is common all branch)`
          : `${branchRole.label} (is different for all the branches)`;

        test.describe(describeTitle, () => {
          const { perm, rbac } = getRolePolicy(branchRole.role);

          if (perm.canRefundOrCorrectSale) {
            test(
              `Refund / correct sale via Order Summary in ${branch.name} as ${branchRole.label}`,
              { tag: [...perm.tags, '@payments', '@refund', '@correct-sale', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(180000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPayments).toBe(true);
                expect(perm.canRefundOrCorrectSale).toBe(true);
                expect(perm.correctSaleMenuHidden).toBe(false);
                expect(rbac.allowedRoutes).toContain('/payments-workspace/payments');
                expect(rbac.visibleSelectors).toContain('[role="menuitem"]:has-text("Correct sale")');

                const authBranchId = branchRole.isCommon ? 'main' : branch.id;
                await authenticateSession(page, context, branchRole.role, authBranchId, baseURL);

                const paymentsPage = new PaymentsPage(page);
                const branchPage = new BranchPage(page);

                let selectedOrder;

                await test.step(`1. Go to Payments > All filter table as ${branchRole.label} in ${branch.name}`, async () => {
                  await paymentsPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (!page.url().includes('/payments-workspace/payments')) {
                    await paymentsPage.goto();
                  }
                  await paymentsPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
                  await paymentsPage.dismissBannerIfPresent(2500);
                  await openPaymentsAllTable(paymentsPage);
                });

                await test.step('2. Select particular member Completed order (#...) and open Order Summary dialog', async () => {
                  selectedOrder = await pickPaymentOrderRow(paymentsPage, true);
                  if (!selectedOrder) {
                    await seedCompletedOrderForBranch(page, branch.name, branchRole.label);
                    await paymentsPage.goto();
                    await branchPage.ensureBranch(branch.name);
                    if (!page.url().includes('/payments-workspace/payments')) {
                      await paymentsPage.goto();
                    }
                    await openPaymentsAllTable(paymentsPage);
                    selectedOrder = await pickPaymentOrderRow(paymentsPage, true);
                  }

                  expect(
                    selectedOrder,
                    `Expected a refundable completed order in Payments > All table for ${branch.name}`
                  ).toBeTruthy();

                  const searchQuery = selectedOrder.orderAria || selectedOrder.customerName;
                  await paymentsPage.search(searchQuery);
                  const orderRow = selectedOrder.orderAria
                    ? paymentsPage.dataRows
                        .filter({ has: page.locator(`button[aria-label="${selectedOrder.orderAria}"]`) })
                        .filter({ hasNotText: /-₹/ })
                        .first()
                    : paymentsPage.getRow(selectedOrder.orderLabel || selectedOrder.customerName);
                  await expect(orderRow).toBeVisible({ timeout: 15000 });

                  const orderLink = paymentsPage.getOrderLinkForRow(orderRow).first();
                  await expect(orderLink).toContainText(/#/);
                  const summaryDialog = await paymentsPage.openOrderSummary(orderRow);
                  if (selectedOrder.orderAria) {
                    await expect(summaryDialog).toContainText(new RegExp(escapeRegExp(selectedOrder.orderAria), 'i'));
                  }
                });

                await test.step('3. Open Order Summary three-dot menu, select Correct sale, and Confirm correction', async () => {
                  const correctSaleDialog = await paymentsPage.openCorrectSaleFromOrderSummary();
                  await expect(correctSaleDialog).toContainText(/refund/i);
                  await expect(paymentsPage.correctSaleConfirmButton).toBeVisible({ timeout: 5000 });

                  await paymentsPage.confirmSaleCorrection({
                    notes: `Automated refund / sale correction in ${branch.name} as ${branchRole.label}`,
                  });

                  await expect(paymentsPage.orderSummaryDialog).toContainText(/order refunded/i);
                  await expect(paymentsPage.orderSummaryDialog).toContainText(/amount refunded/i);
                  await expect(paymentsPage.orderSummaryDialog).toContainText(/credit note/i);
                });

                await test.step('4. Close Order Summary and verify refund entry appears in Payments All table', async () => {
                  await paymentsPage.closeOrderSummary();
                  const searchQuery = selectedOrder.orderAria || selectedOrder.customerName;
                  await paymentsPage.search(searchQuery);
                  const reversalRow = paymentsPage.dataRows.filter({ hasText: /-₹/ }).first();
                  await expect(reversalRow).toBeVisible({ timeout: 15000 });
                  if (selectedOrder.orderLabel) {
                    await expect(reversalRow).toContainText(new RegExp(escapeRegExp(selectedOrder.orderLabel), 'i'));
                  }
                });
              }
            );
          } else if (perm.canAccessPayments) {
            test(
              `Verify Correct sale / refund RBAC restriction in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@payments', '@refund', '@correct-sale', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(120000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPayments).toBe(true);
                expect(perm.canRefundOrCorrectSale).toBe(false);
                expect(perm.correctSaleMenuHidden).toBe(true);
                expect(rbac.allowedRoutes).toContain('/payments-workspace/payments');
                expect(rbac.hiddenSelectors).toContain('[role="menuitem"]:has-text("Correct sale")');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const paymentsPage = new PaymentsPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Go to Payments > All filter table as ${branchRole.label} in ${branch.name}`, async () => {
                  await paymentsPage.goto();
                  await branchPage.ensureBranch(branch.name);
                  if (!page.url().includes('/payments-workspace/payments')) {
                    await paymentsPage.goto();
                  }
                  await paymentsPage.waitForAppReady();
                  await expect(page).toHaveURL(/.*\/payments-workspace\/payments/);
                  await paymentsPage.dismissBannerIfPresent(2500);
                  await openPaymentsAllTable(paymentsPage);
                });

                await test.step(`2. Open existing Order Summary and verify Correct sale menu option is hidden for ${branchRole.label}`, async () => {
                  const existingOrder = await pickPaymentOrderRow(paymentsPage, false);
                  expect(
                    existingOrder,
                    `Expected at least one order in Payments > All table for ${branch.name}`
                  ).toBeTruthy();

                  const searchQuery = existingOrder.orderAria || existingOrder.customerName;
                  await paymentsPage.search(searchQuery);
                  const targetRow = existingOrder.orderAria
                    ? paymentsPage.dataRows.filter({ has: page.locator(`button[aria-label="${existingOrder.orderAria}"]`) }).first()
                    : paymentsPage.getRow(existingOrder.orderLabel || existingOrder.customerName);
                  await expect(targetRow).toBeVisible({ timeout: 15000 });

                  await paymentsPage.openOrderSummary(targetRow);
                  if (await paymentsPage.orderSummaryMoreActionsButton.isVisible({ timeout: 3000 }).catch(() => false)) {
                    await paymentsPage.openOrderSummaryMoreActions();
                    await expect(paymentsPage.menuItemCorrectSale.first()).toBeHidden({ timeout: 5000 });
                    await page.keyboard.press('Escape').catch(() => {});
                  } else {
                    await expect(paymentsPage.menuItemCorrectSale.first()).toBeHidden({ timeout: 3000 });
                  }
                });
              }
            );
          } else {
            test(
              `Verify Payments & Correct sale RBAC block in ${branch.name} for ${branchRole.label}`,
              { tag: [...perm.tags, '@rbac-restriction', '@payments', '@refund', '@correct-sale', `@branch-${branch.id}`] },
              async ({ page, context, baseURL }) => {
                test.setTimeout(90000);

                // Validate matrix alignment between permissions-matrix and rbac-matrix
                expect(perm.canAccessPayments).toBe(false);
                expect(perm.canRefundOrCorrectSale).toBe(false);
                expect(perm.correctSaleMenuHidden).toBe(true);
                expect(rbac.deniedRoutes).toContain('/payments-workspace/payments');
                expect(rbac.hiddenSelectors).toContain('[role="menuitem"]:has-text("Correct sale")');

                await authenticateSession(page, context, branchRole.role, branch.id, baseURL);

                const paymentsPage = new PaymentsPage(page);
                const branchPage = new BranchPage(page);

                await test.step(`1. Verify ${branch.name} and confirm Payments nav item is hidden for ${branchRole.label}`, async () => {
                  await paymentsPage.navigate('/dashboard');
                  await branchPage.ensureBranch(branch.name);
                  await paymentsPage.dismissBannerIfPresent(2500);
                  await expect(page.locator('nav, aside').getByText(/^payments$/i)).toBeHidden({ timeout: 5000 });
                });

                await test.step(`2. Attempt direct /payments-workspace/payments access and verify RBAC block for ${branchRole.label}`, async () => {
                  await paymentsPage.navigate('/payments-workspace/payments');
                  await expect(page).toHaveURL(/.*\/(unauthorized|dashboard)/i, { timeout: 10000 });
                  await expect(paymentsPage.dataGrid.first()).toBeHidden({ timeout: 5000 });
                  await expect(paymentsPage.menuItemCorrectSale.first()).toBeHidden({ timeout: 3000 });
                });
              }
            );
          }
        });
      }
    });
  }
});
