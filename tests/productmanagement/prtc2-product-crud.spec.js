// @ts-check
const { test, expect } = require('@playwright/test');
const { ProductCatalogPage, columnHeader } = require('../../pages/ProductsPage.js');
const { BRANCHES, BRANCH_ROLES } = require('../data/permissions-matrix.js');
const { deleteQaRecords, getRolePolicy, openAs, qaName } = require('../support/workspace-helper.js');

/**
 * Create, edit and delete a product in every branch, for every role that may add products.
 * Everything created here is named "QA-..." and removed by Admin afterwards.
 */
test.describe('Product create, edit and delete', () => {
  /** @type {{ products: string[], categories: string[], brands: string[] }} */
  let created;
  let createdBranch = '';

  test.beforeEach(() => {
    created = { products: [], categories: [], brands: [] };
  });

  test.afterEach(async ({ browser, baseURL }) => {
    test.setTimeout(180000);
    await deleteQaRecords({ browser, baseURL }, createdBranch, created);
  });

  for (const branch of BRANCHES) {
    test.describe(branch.name, () => {
      for (const branchRole of BRANCH_ROLES) {
        const { perm } = getRolePolicy(branchRole.role);
        if (!perm.canAddProduct) continue;

        test(
          `[Critical] TC-PROD-POS-01, POS-02, POS-04, NEG-11 ${branchRole.label} manages a product in ${branch.name}`,
          { tag: [...perm.tags, '@critical', '@products', '@product-crud', `@branch-${branch.id}`] },
          async ({ page, context, baseURL }) => {
            test.setTimeout(150000);
            createdBranch = branch.id;
            const catalog = new ProductCatalogPage(page);
            const name = qaName('Prod');
            const editedName = `${name}-Edited`;
            const category = qaName('Cat');
            const brand = qaName('Brand');

            await openAs({ page, context, baseURL }, { role: branchRole.role, branchId: branch.id, path: catalog.url });

            await test.step('Create a product with the required fields', async () => {
              created.products.push(name);
              created.categories.push(category);
              created.brands.push(brand);
              await catalog.createProduct({ name, price: 1499, category, brand });
              await expect(page.getByText(`${name} added.`)).toBeVisible();
              await expect(catalog.getRow(name)).toContainText('₹1499');
              await expect(catalog.getRow(name)).toContainText('active');
            });

            await test.step('Edit the name and price', async () => {
              await catalog.editProduct(name, { name: editedName, price: 1599 });
              await expect(catalog.getRow(editedName)).toContainText('₹1599');
            });

            await test.step('The change is kept after a reload', async () => {
              await page.reload();
              await expect(catalog.getRow(editedName)).toContainText('₹1599', { timeout: 20000 });
            });

            if (perm.canDeleteProduct) {
              await test.step('Delete the product', async () => {
                await catalog.getDeleteButtonForRow(editedName).click();
                await expect(catalog.deleteConfirmDialog).toContainText(`Delete "${editedName}"? This cannot be undone.`);
                await catalog.confirmDeleteButton.click();
                await expect(catalog.getRow(editedName)).toHaveCount(0, { timeout: 10000 });
                await page.reload();
                await expect(columnHeader(page, 'Product')).toBeVisible({ timeout: 20000 });
                await page.waitForTimeout(2500);
                await expect(catalog.getRow(editedName)).toHaveCount(0);
              });
            } else {
              await test.step('Delete is not offered on the row', async () => {
                await expect(catalog.getEditButtonForRow(editedName)).toBeVisible();
                await expect(catalog.getDeleteButtonForRow(editedName)).toHaveCount(0);
              });
            }
          }
        );
      }
    });
  }
});
