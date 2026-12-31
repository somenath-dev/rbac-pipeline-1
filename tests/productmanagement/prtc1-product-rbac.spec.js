// @ts-check
const { test, expect } = require('@playwright/test');
const { ProductCatalogPage, SuppliersPage, columnHeader } = require('../../pages/ProductsPage.js');
const { BRANCHES, BRANCH_ROLES } = require('../data/permissions-matrix.js');
const { expectRouteBlocked, expectRouteOpen, getRolePolicy, openAs } = require('../support/workspace-helper.js');

/**
 * Products RBAC matrix: 3 branches x 4 roles. Read-only.
 * Expected access comes from tests/data/permissions-matrix.js.
 * Manual cases: test-cases/11_products_test_cases.md (TC-PROD-RBAC-01 to 04).
 */
test.describe('Products RBAC matrix', () => {
  for (const branch of BRANCHES) {
    test.describe(branch.name, () => {
      for (const branchRole of BRANCH_ROLES) {
        const { perm, rbac } = getRolePolicy(branchRole.role);
        const restricted = !perm.canDeleteProduct;

        test(
          `[Critical] ${branchRole.label} has the correct Products access in ${branch.name}`,
          { tag: [...perm.tags, '@critical', '@products', '@rbac', ...(restricted ? ['@rbac-restriction'] : []), `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(150000);
            const catalog = new ProductCatalogPage(page);
            const suppliers = new SuppliersPage(page);
            const movementsGrid = page.getByRole('grid');

            await openAs({ page, context, baseURL }, { role: branchRole.role, branchId: branch.id, path: '/' });

            if (!perm.canViewProducts) {
              expect(rbac.deniedRoutes).toContain('/products');
              await test.step('Products is not in the sidebar', async () => {
                const sidebar = page.getByRole('navigation');
                await expect(sidebar.getByText('Members', { exact: true }).first()).toBeVisible({ timeout: 15000 });
                await expect(sidebar.getByText('Products', { exact: true })).toHaveCount(0);
              });
              for (const path of ['/products', '/products/inventory', '/products/catalog', '/products/suppliers', '/products/movements', '/products/reports']) {
                await test.step(`${path} is blocked`, () => expectRouteBlocked(page, path));
              }
              return;
            }

            expect(rbac.allowedRoutes).toContain('/products');

            await test.step('/products opens Inventory', async () => {
              await expectRouteOpen(page, '/products', catalog.viewInventoryButton, /\/products\/inventory$/);
              await expect(catalog.viewInventoryButton).toBeChecked();
            });

            await test.step('Catalog buttons match the matrix', async () => {
              await expectRouteOpen(page, '/products/catalog', columnHeader(page, 'Product'));
              await expect(catalog.addProductButton).toBeVisible({ visible: perm.canAddProduct });
              await expect(catalog.actionsColumnHeader).toBeVisible({ visible: perm.canEditProduct });
              if (!perm.canDeleteProduct) await expect(catalog.deleteButtons).toHaveCount(0);
              if (!perm.canEditProduct) await expect(catalog.editButtons).toHaveCount(0);
            });

            await test.step('Category and brand buttons match the matrix', async () => {
              await catalog.openList('categories');
              await expect(catalog.addCategoryButton).toBeVisible({ visible: perm.canManageCatalogEntries });
              if (!perm.canDeleteCatalogEntries) await expect(catalog.deleteButtons).toHaveCount(0);
              await catalog.openList('brands');
              await expect(catalog.addBrandButton).toBeVisible({ visible: perm.canManageCatalogEntries });
              if (!perm.canDeleteCatalogEntries) await expect(catalog.deleteButtons).toHaveCount(0);
            });

            await test.step('Suppliers access matches the matrix', async () => {
              await expect(catalog.viewSuppliersButton).toBeVisible({ visible: perm.canAccessSuppliers });
              if (perm.canAccessSuppliers) {
                await expectRouteOpen(page, '/products/suppliers', columnHeader(page, 'Supplier'));
                await expect(suppliers.addSupplierButton).toBeVisible({ visible: perm.canAddSupplier });
                if (!perm.canDeleteSupplier) await expect(catalog.deleteButtons).toHaveCount(0);
              } else {
                await expectRouteBlocked(page, '/products/suppliers');
              }
            });

            await test.step('Movements opens', () => expectRouteOpen(page, '/products/movements', movementsGrid.first()));

            await test.step('Product reports access matches the matrix', async () => {
              if (perm.canAccessProductReports) {
                await page.goto('/products/reports');
                await expect(page).toHaveURL(/\/reports\/products$/, { timeout: 15000 });
              } else {
                await expectRouteBlocked(page, '/products/reports');
              }
            });
          }
        );
      }
    });
  }

  test(
    '[Critical] TC-PROD-NEG-12 Signed-out visitor cannot open Products',
    { tag: ['@critical', '@products', '@rbac', '@rbac-restriction'] },
    async ({ page }) => {
      for (const path of ['/products/catalog', '/products/inventory', '/products/suppliers']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/signin/, { timeout: 15000 });
        await expect(page.getByRole('grid')).toHaveCount(0);
      }
    }
  );
});
