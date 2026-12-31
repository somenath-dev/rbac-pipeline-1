// @ts-check
const { test, expect } = require('@playwright/test');
const { InvoicePreviewModal } = require('../../pages/InvoicePreviewModal.js');
const { OrdersPage } = require('../../pages/OrdersPage.js');
const { PaymentsPage } = require('../../pages/PaymentsPage.js');
const { BRANCHES, BRANCH_ROLES } = require('../data/permissions-matrix.js');
const { expectRouteBlocked, expectRouteOpen, getRolePolicy, openAs } = require('../support/workspace-helper.js');

/**
 * Invoices RBAC matrix: 3 branches x 4 roles. Read-only.
 * Expected access comes from tests/data/permissions-matrix.js.
 * Manual cases: test-cases/09_invoices_test_cases.md (TC-INV-RBAC-01 to 04).
 */
test.describe('Invoices RBAC matrix', () => {
  for (const branch of BRANCHES) {
    test.describe(branch.name, () => {
      for (const branchRole of BRANCH_ROLES) {
        const { perm, rbac } = getRolePolicy(branchRole.role);
        const restricted = !perm.canAccessBilling;

        test(
          `[Critical] ${branchRole.label} has the correct invoice access in ${branch.name}`,
          { tag: [...perm.tags, '@critical', '@invoices', '@rbac', ...(restricted ? ['@rbac-restriction'] : []), `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(150000);
            const orders = new OrdersPage(page);
            const payments = new PaymentsPage(page);
            const invoice = new InvoicePreviewModal(page);

            await openAs({ page, context, baseURL }, { role: branchRole.role, branchId: branch.id, path: '/' });

            if (perm.canAccessOrders) {
              await test.step('Sales orders opens', async () => {
                await expectRouteOpen(page, '/sales/orders', orders.searchInput);
                await orders.allTimePeriodButton.click();
                await expect(orders.allTimePeriodButton).toBeChecked();
              });
              await test.step('Invoice preview opens from an order', async () => {
                expect(perm.canViewInvoices).toBe(true);
                const firstRow = page.locator('.MuiDataGrid-row').first();
                const hasOrders = await firstRow.waitFor({ timeout: 10000 }).then(() => true).catch(() => false);
                if (!hasOrders) {
                  test.info().annotations.push({ type: 'not-checked', description: `${branch.name} has no orders, so the preview could not be opened` });
                  return;
                }
                await firstRow.getByRole('menuitem', { name: 'Download Invoice' }).click();
                const data = await invoice.read();
                expect(data.invoiceNumber).toMatch(/^INV\d{12}$/);
                await invoice.close();
              });
            } else {
              await test.step('Sales orders does not open', async () => {
                await page.goto('/sales/orders');
                await expect(page).not.toHaveURL(/\/sales\/orders/, { timeout: 15000 });
                await expect(page.getByRole('menuitem', { name: 'Download Invoice' })).toHaveCount(0);
              });
            }

            await test.step('Payments access matches the matrix', async () => {
              if (perm.canAccessPayments) {
                expect(rbac.allowedRoutes).toContain('/payments-workspace/payments');
                await expectRouteOpen(page, '/payments-workspace/payments', payments.searchInput);
              } else {
                expect(rbac.deniedRoutes).toContain('/payments-workspace/payments');
                await expectRouteBlocked(page, '/payments-workspace/payments');
              }
            });

            await test.step('ScoreFit billing invoices access matches the matrix', async () => {
              if (perm.canAccessBilling) {
                await expectRouteOpen(page, '/billing-invoice', page.getByRole('heading', { name: 'Billing & Invoices' }).first());
              } else {
                expect(rbac.deniedRoutes).toContain('/billing-invoice');
                await expectRouteBlocked(page, '/billing-invoice');
              }
            });

            await test.step('Invoice settings access matches the matrix', async () => {
              if (perm.canAccessTenantSettings) {
                await expectRouteOpen(page, '/tenant-settings', page.getByRole('heading', { name: 'Invoice message' }).first());
              } else {
                await expectRouteBlocked(page, '/tenant-settings');
              }
            });
          }
        );
      }
    });
  }

  test(
    '[Critical] TC-INV-RBAC-05 Signed-out visitor cannot open invoice pages',
    { tag: ['@critical', '@invoices', '@rbac', '@rbac-restriction'] },
    async ({ page }) => {
      for (const path of ['/sales/orders', '/payments-workspace/payments', '/billing-invoice', '/tenant-settings']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/signin/, { timeout: 15000 });
      }
    }
  );
});
