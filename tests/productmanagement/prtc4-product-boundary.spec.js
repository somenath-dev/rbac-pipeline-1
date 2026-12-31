// @ts-check
const { test, expect } = require('@playwright/test');
const { ProductCatalogPage } = require('../../pages/ProductsPage.js');
const { deleteQaRecords, openAs, qaName, runKnownDefect } = require('../support/workspace-helper.js');

/**
 * Boundary tests for the Add product form. Admin, "max branch".
 * Everything created here is named "QA-..." and removed afterwards.
 */
const BRANCH = 'max-plan';
const PRICE_ERROR = 'Enter a price above ₹0';

test.describe('Product boundary tests', () => {
  /** @type {{ products: string[], categories: string[], brands: string[] }} */
  let created;
  /** @type {ProductCatalogPage} */
  let catalog;

  test.beforeEach(async ({ page, context, baseURL }) => {
    test.setTimeout(150000);
    created = { products: [], categories: [], brands: [] };
    catalog = new ProductCatalogPage(page);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: catalog.url });
    await expect(catalog.addProductButton).toBeVisible({ timeout: 20000 });
  });

  test.afterEach(async ({ browser, baseURL }) => {
    test.setTimeout(240000);
    await deleteQaRecords({ browser, baseURL }, BRANCH, created);
  });

  const newProduct = (extra = {}) => {
    const data = { name: qaName('Prod'), price: 500, category: qaName('Cat'), brand: qaName('Brand'), ...extra };
    created.products.push(data.name);
    created.categories.push(data.category);
    created.brands.push(data.brand);
    return data;
  };

  test('[Boundary] TC-PROD-BND-01, NEG-02 Price must be above 0', { tag: ['@admin', '@boundary', '@products', '@validation'] }, async () => {
    await catalog.openAddProductModal();
    const price = catalog.productModal.getByRole('spinbutton', { name: 'Selling price' });
    for (const value of ['', '0', '-0.01', '-150']) {
      await test.step(`Price "${value}" is rejected`, async () => {
        await price.fill(value);
        await catalog.saveProductButton.click();
        await expect(catalog.fieldErrors.filter({ hasText: PRICE_ERROR })).toBeVisible();
      });
    }
    await test.step('Letters cannot be typed', async () => {
      await price.fill('');
      await price.pressSequentially('abc');
      await expect(price).toHaveValue('');
    });
    await test.step('Price 1 is accepted', async () => {
      await price.fill('1');
      await catalog.saveProductButton.click();
      await expect(catalog.fieldErrors.filter({ hasText: PRICE_ERROR })).toHaveCount(0);
    });
  });

  for (const price of ['1', '99999999']) {
    test(`[Boundary] TC-PROD-BND-02 Product with price ${price} is saved and shown`, { tag: ['@admin', '@boundary', '@products'] }, async () => {
      const product = newProduct({ price });
      await catalog.createProduct(product);
      await expect(catalog.getRow(product.name)).toContainText(`₹${price}`);
    });
  }

  for (const [price, shown] of [['150.5', '₹151'], ['0.01', '₹0']]) {
    test(`[Boundary] TC-PROD-BND-03 Price ${price} should not be rounded in the catalog`, { tag: ['@admin', '@boundary', '@products', '@known-defect'] }, async () => {
      const product = newProduct({ price });
      await catalog.createProduct(product);
      await expect(catalog.getRow(product.name)).toBeVisible();
      await runKnownDefect(`Price ${price} is accepted but the catalog shows ${shown}`, async () => {
        await expect(catalog.getRow(product.name)).toContainText(new RegExp(`₹${price.replace('.', '\\.')}0?(?!\\d)`));
      });
    });
  }

  test('[Boundary] TC-PROD-BND-04 HSN code stops at 8 characters', { tag: ['@admin', '@boundary', '@products'] }, async () => {
    await catalog.openAddProductModal();
    await catalog.openMoreOptions();
    await catalog.hsnInput.pressSequentially('12345678');
    await expect(catalog.hsnInput).toHaveValue('12345678');
    await catalog.hsnInput.pressSequentially('9');
    await expect(catalog.hsnInput).toHaveValue('12345678');
  });

  test('[Boundary] TC-PROD-BND-05 Product name of only spaces is rejected', { tag: ['@admin', '@boundary', '@products', '@validation'] }, async () => {
    await catalog.openAddProductModal();
    await catalog.productNameInput.fill('     ');
    await catalog.saveProductButton.click();
    await expect(catalog.fieldErrors.filter({ hasText: 'Enter a product name' })).toBeVisible();
  });

  test('[Boundary] TC-PROD-EDGE-03 200-character name and 1,000-character description are kept in full', { tag: ['@admin', '@boundary', '@products'] }, async () => {
    const product = newProduct({ description: 'D'.repeat(1000) });
    created.products.pop();
    product.name = product.name.padEnd(200, 'x');
    created.products.push(product.name);
    await catalog.createProduct(product);
    await catalog.getEditButtonForRow(product.name).click();
    await catalog.openMoreOptions();
    await expect(catalog.productNameInput).toHaveValue(product.name);
    await expect(catalog.descriptionInput).toHaveValue(product.description);
  });

  test('[Boundary] TC-PROD-BND-06 Low-stock alert accepts 0 and rejects a negative number', { tag: ['@admin', '@boundary', '@products', '@validation'] }, async () => {
    const product = newProduct();
    await catalog.openAddProductModal();
    await catalog.fillProductForm({ ...product, lowStockThreshold: -1 });
    await catalog.saveProductButton.click();
    await expect(catalog.fieldErrors.first()).toBeVisible();
    await expect(catalog.productModal).toBeVisible();
    await catalog.lowStockThresholdInput.fill('0');
    await catalog.saveProduct();
    await expect(catalog.getRow(product.name)).toBeVisible();
  });
});
