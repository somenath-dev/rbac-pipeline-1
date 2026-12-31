// @ts-check
const { test, expect } = require('@playwright/test');
const { ProductCatalogPage, ProductsPage, columnHeader } = require('../../pages/ProductsPage.js');
const { deleteQaRecords, openAs, qaName, runKnownDefect } = require('../support/workspace-helper.js');

/**
 * Product catalog functional tests, run as Admin in "max branch" (its catalog is normally empty).
 * Everything created here is named "QA-..." and removed afterwards.
 */
const BRANCH = 'max-plan';
const LOOKS = ['Protein', 'Apparel', 'Bottle', 'Snacks', 'Gear', 'Generic'];

test.describe('Product catalog functional tests', () => {
  /** @type {{ products: string[], categories: string[], brands: string[] }} */
  let created;
  /** @type {ProductCatalogPage} */
  let catalog;

  /** Register names for cleanup before they are used. */
  const newProduct = (extra = {}) => {
    const data = { name: qaName('Prod'), price: 500, category: qaName('Cat'), brand: qaName('Brand'), ...extra };
    created.products.push(data.name);
    created.categories.push(data.category);
    created.brands.push(data.brand);
    return data;
  };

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

  test('[High] TC-PROD-POS-07 The four Products views open their own page', { tag: ['@admin', '@high', '@products'] }, async ({ page }) => {
    for (const [button, url] of /** @type {const} */ ([
      [catalog.viewInventoryButton, /\/products\/inventory$/],
      [catalog.viewSuppliersButton, /\/products\/suppliers$/],
      [catalog.viewMovementsButton, /\/products\/movements$/],
      [catalog.viewCatalogButton, /\/products\/catalog$/],
    ])) {
      await button.click();
      await expect(page).toHaveURL(url);
      await expect(button).toBeChecked();
    }
  });

  test('[High] TC-PROD-POS-06, POS-08, POS-12 Lists, columns and counts are correct', { tag: ['@admin', '@high', '@products'] }, async ({ page }) => {
    const product = newProduct();
    await catalog.createProduct(product);

    await test.step('Products table columns', async () => {
      for (const header of ['Product', 'Price', 'SKU', 'Status', 'Actions']) {
        await expect(columnHeader(page, header)).toBeVisible();
      }
      await expect(catalog.getEditButtonForRow(product.name)).toBeVisible();
      await expect(catalog.getDeleteButtonForRow(product.name)).toBeVisible();
    });

    for (const [list, tab, name] of /** @type {const} */ ([
      ['products', catalog.productsTab, product.name],
      ['categories', catalog.categoriesTab, product.category],
      ['brands', catalog.brandsTab, product.brand],
    ])) {
      await test.step(`${list}: new record is listed and the count matches the rows`, async () => {
        await catalog.openList(list);
        await expect(catalog.getRow(name)).toBeVisible({ timeout: 10000 });
        await expect(async () => {
          const rows = await catalog.tableRows.count();
          await expect(tab).toHaveAccessibleName(new RegExp(` ${rows}$`), { timeout: 1000 });
        }).toPass({ timeout: 10000 });
      });
    }
  });

  test('[High] TC-PROD-POS-09, EDGE-04, EDGE-05 Add product dialog has the right fields', { tag: ['@admin', '@high', '@products'] }, async () => {
    await catalog.openAddProductModal();
    const modal = catalog.productModal;
    for (const button of [catalog.changePhotoButton, catalog.removePhotoButton, catalog.cancelModalButton, catalog.saveProductButton]) {
      await expect(button).toBeVisible();
    }
    for (const look of LOOKS) await expect(modal.getByRole('img', { name: look, exact: true })).toBeVisible();
    await expect(modal.getByRole('textbox', { name: 'Product name' })).toBeVisible();
    await expect(modal.getByRole('spinbutton', { name: 'Selling price' })).toBeVisible();
    await expect(modal.getByRole('combobox', { name: 'Category' })).toBeVisible();
    await expect(modal.getByRole('combobox', { name: 'Brand' })).toBeVisible();
    await expect(modal.getByRole('spinbutton', { name: 'Low-stock alert' })).toBeVisible();

    await catalog.openMoreOptions();
    for (const field of [catalog.skuInput, catalog.barcodeInput, catalog.hsnInput, catalog.descriptionInput]) await expect(field).toBeVisible();
    await expect(catalog.trackStockSwitch).toBeChecked();
    await expect(modal).toContainText('Needed to sell this product on a GST tax invoice.');

    // Fields the spec says must not exist here
    await expect(modal.getByLabel(/\bmrp\b|cost price|variant|status|gst (rate|%)|tax rate/i)).toHaveCount(0);
  });

  for (const [field, message] of /** @type {const} */ ([
    ['name', 'Enter a product name'],
    ['price', 'Enter a price above ₹0'],
    ['category', 'Choose or add a category'],
    ['brand', 'Choose or add a brand'],
  ])) {
    test(`[High] TC-PROD-NEG-03 Product is not saved without ${field}`, { tag: ['@admin', '@high', '@products', '@validation'] }, async () => {
      const data = newProduct();
      // chooseOrAdd stores a new category/brand, so the cleanup list above stays valid
      await catalog.openAddProductModal();
      await catalog.fillProductForm({ ...data, [field]: undefined });
      await catalog.saveProductButton.click();
      await expect(catalog.fieldErrors).toHaveText([message]);
      await catalog.cancelModalButton.click();
      await expect(catalog.productModal).toBeHidden();
      await expect(catalog.getRow(data.name)).toHaveCount(0);
    });
  }

  test('[High] TC-PROD-POS-17 New product has one Default variant with no stock', { tag: ['@admin', '@high', '@products'] }, async ({ page }) => {
    const product = newProduct();
    await catalog.createProduct(product);
    const inventory = new ProductsPage(page);
    await inventory.goto();
    const row = page.locator('.MuiDataGrid-row').filter({ hasText: product.name });
    await expect(row).toHaveCount(1, { timeout: 20000 });
    await expect(row.getByRole('gridcell', { name: 'Default', exact: true })).toBeVisible();
    await expect(row.getByRole('gridcell', { name: '0', exact: true }).first()).toBeVisible();
    await expect(row.getByRole('menuitem', { name: 'Add stock' })).toBeVisible(); // TC-PROD-POS-03
  });

  test('[High] TC-PROD-EDGE-11 Product is not visible in another branch', { tag: ['@admin', '@high', '@products'] }, async ({ browser, baseURL }) => {
    const product = newProduct();
    await catalog.createProduct(product);
    // Manager is fixed to one branch, so this does not switch Admin's active branch.
    const context = await browser.newContext({ baseURL });
    try {
      const page = await context.newPage();
      const other = new ProductCatalogPage(page);
      await openAs({ page, context, baseURL }, { role: 'manager', branchId: 'basic-plan', path: other.url });
      await expect(other.tableRows.first()).toBeVisible({ timeout: 20000 });
      await expect(other.getRow(product.name)).toHaveCount(0);
    } finally {
      await context.close();
    }
  });

  test('[Medium] TC-PROD-POS-11 Optional fields are kept', { tag: ['@admin', '@medium', '@products'] }, async () => {
    const product = newProduct({
      sku: `SKU${Date.now()}`, barcode: '8901234567890', hsnCode: '21069099', description: 'QA description', lowStockThreshold: 5, defaultLook: 'Gear',
    });
    await catalog.createProduct(product);
    await expect(catalog.getRow(product.name)).toContainText(product.sku);

    await catalog.getEditButtonForRow(product.name).click();
    await expect(catalog.productModal).toBeVisible();
    await catalog.openMoreOptions();
    await expect(catalog.productNameInput).toHaveValue(product.name);
    await expect(catalog.sellingPriceInput.first()).toHaveValue('500');
    await expect(catalog.lowStockThresholdInput).toHaveValue('5');
    await expect(catalog.skuInput).toHaveValue(product.sku);
    await expect(catalog.barcodeInput).toHaveValue(product.barcode);
    await expect(catalog.hsnInput).toHaveValue(product.hsnCode);
    await expect(catalog.descriptionInput).toHaveValue(product.description);
    await expect(catalog.productModal.getByRole('combobox', { name: 'Category' })).toHaveValue(product.category);
    await expect(catalog.productModal.getByRole('combobox', { name: 'Brand' })).toHaveValue(product.brand);
  });

  test('[Medium] TC-PROD-NEG-08 Cancel does not create a product', { tag: ['@admin', '@medium', '@products'] }, async () => {
    const product = newProduct();
    await catalog.openAddProductModal();
    await catalog.fillProductForm({ name: product.name, price: product.price });
    await catalog.cancelModalButton.click();
    await expect(catalog.productModal).toBeHidden();
    await expect(catalog.getRow(product.name)).toHaveCount(0);
  });

  test('[Medium] TC-PROD-NEW-01 Cancel should not leave a new category behind', { tag: ['@admin', '@medium', '@products', '@known-defect'] }, async () => {
    const product = newProduct();
    await catalog.openAddProductModal();
    await catalog.selectCategory(product.category);
    await catalog.cancelModalButton.click();
    await expect(catalog.productModal).toBeHidden();
    await catalog.openList('categories');
    await catalog.page.waitForTimeout(1500);
    await runKnownDefect('A category typed in Add product is saved at once and stays after Cancel', async () => {
      await expect(catalog.getRow(product.category)).toHaveCount(0);
    });
  });

  test('[Medium] TC-PROD-NEG-07 Cancel on the delete message keeps the product', { tag: ['@admin', '@medium', '@products'] }, async () => {
    const product = newProduct();
    await catalog.createProduct(product);
    await catalog.getDeleteButtonForRow(product.name).click();
    await expect(catalog.deleteConfirmDialog).toBeVisible();
    await catalog.cancelDeleteButton.click();
    await expect(catalog.deleteConfirmDialog).toBeHidden();
    await expect(catalog.getRow(product.name)).toBeVisible();
  });

  test('[Medium] TC-PROD-NEG-01 A second product with the same SKU is not saved', { tag: ['@admin', '@medium', '@products', '@validation'] }, async () => {
    const first = newProduct({ sku: `SKU${Date.now()}` });
    await catalog.createProduct(first);
    const second = { ...first, name: qaName('Prod') };
    created.products.push(second.name);
    await catalog.openAddProductModal();
    await catalog.fillProductForm(second);
    await catalog.saveProductButton.click();
    await expect(catalog.page.getByRole('alert').or(catalog.fieldErrors).filter({ hasText: /sku/i }).first()).toBeVisible({ timeout: 10000 });
    await expect(catalog.productModal).toBeVisible();
    await catalog.cancelModalButton.click();
    await expect(catalog.getRow(second.name)).toHaveCount(0);
  });

  test('[Medium] TC-PROD-EDGE-09 Double-click on Save creates one product', { tag: ['@admin', '@medium', '@products'] }, async ({ page }) => {
    const product = newProduct();
    await catalog.openAddProductModal();
    await catalog.fillProductForm(product);
    await catalog.saveProductButton.dblclick();
    await expect(catalog.productModal).toBeHidden({ timeout: 15000 });
    await page.waitForTimeout(2500);
    await expect(catalog.tableRows.filter({ hasText: product.name })).toHaveCount(1);
  });

  test('[Medium] TC-PROD-EDGE-10 Product still opens after its category is deleted', { tag: ['@admin', '@medium', '@products'] }, async () => {
    const product = newProduct();
    await catalog.createProduct(product);
    await catalog.openList('categories');
    await catalog.deleteProduct(product.category);
    await catalog.openList('products');
    await catalog.getEditButtonForRow(product.name).click();
    await expect(catalog.productNameInput).toHaveValue(product.name);
    await expect(catalog.productModal.getByRole('combobox', { name: 'Category' })).toHaveValue(product.category);
  });

  test('[Medium] TC-PROD-NEW-02 Search finds a product by name', { tag: ['@admin', '@medium', '@products'] }, async () => {
    const product = newProduct();
    await catalog.createProduct(product);
    await catalog.searchProduct(product.name);
    await expect(catalog.tableRows).toHaveCount(1);
    await expect(catalog.getRow(product.name)).toBeVisible();
    await catalog.searchProduct('zz-no-such-product');
    await expect(catalog.tableRows).toHaveCount(0);
  });

  test('[Low] TC-PROD-EDGE-01 Special characters and script text are shown as plain text', { tag: ['@admin', '@low', '@products'] }, async ({ page }) => {
    let dialogOpened = false;
    page.on('dialog', async (d) => { dialogOpened = true; await d.dismiss(); });
    const product = newProduct();
    created.products.pop();
    product.name = `${product.name} 🥛 100% (Vanilla) & Co' <script>alert(1)</script>`;
    created.products.push(product.name);
    await catalog.createProduct(product);
    await expect(catalog.getRow(product.name)).toBeVisible();
    await page.reload();
    await expect(catalog.getRow(product.name)).toBeVisible({ timeout: 20000 });
    expect(dialogOpened).toBe(false);
  });
});
