// @ts-check
const { test, expect } = require('@playwright/test');
const { CatalogEntryDialog, ProductCatalogPage, SuppliersPage, columnHeader } = require('../../pages/ProductsPage.js');
const { deleteQaRecords, openAs, qaName, runKnownDefect } = require('../support/workspace-helper.js');

/**
 * Categories, brands and suppliers. Admin, "max branch".
 * Everything created here is named "QA-..." and removed afterwards.
 */
const BRANCH = 'max-plan';

test.describe('Categories, brands and suppliers', () => {
  /** @type {{ categories: string[], brands: string[], suppliers: string[] }} */
  let created;

  test.beforeEach(() => {
    test.setTimeout(150000);
    created = { categories: [], brands: [], suppliers: [] };
  });

  test.afterEach(async ({ browser, baseURL }) => {
    test.setTimeout(240000);
    await deleteQaRecords({ browser, baseURL }, BRANCH, created);
  });

  for (const entry of /** @type {const} */ ([
    { list: 'categories', label: 'Category', button: 'addCategoryButton', posId: 'TC-PROD-POS-13' },
    { list: 'brands', label: 'Brand', button: 'addBrandButton', posId: 'TC-PROD-POS-14' },
  ])) {
    test(`[High] ${entry.posId} Create a ${entry.label} and use it in Add product`, { tag: ['@admin', '@high', '@products', '@catalog-entries'] }, async ({ page, context, baseURL }) => {
      const catalog = new ProductCatalogPage(page);
      const dialog = new CatalogEntryDialog(page);
      const name = qaName(entry.label);
      created[entry.list].push(name);
      await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: catalog.url });
      await catalog.openList(entry.list);
      await catalog[entry.button].click();
      await expect(dialog.dialog).toBeVisible();
      if (entry.list === 'categories') await expect(dialog.dialog.getByRole('spinbutton', { name: 'Sort order' })).toHaveValue('0');
      await dialog.nameInput.fill(name);
      await dialog.save();
      await expect(catalog.getRow(name)).toBeVisible({ timeout: 10000 });

      await catalog.openList('products');
      await catalog.openAddProductModal();
      const field = catalog.productModal.getByRole('combobox', { name: entry.label });
      await field.click();
      await field.fill(name);
      await expect(page.getByRole('option', { name, exact: true })).toBeVisible();
    });

    test(`[Medium] TC-PROD-NEG-04 ${entry.label} without a name is not saved`, { tag: ['@admin', '@medium', '@products', '@catalog-entries', '@validation'] }, async ({ page, context, baseURL }) => {
      const catalog = new ProductCatalogPage(page);
      const dialog = new CatalogEntryDialog(page);
      await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: catalog.url });
      await catalog.openList(entry.list);
      const before = await catalog.tableRows.count();
      await catalog[entry.button].click();
      for (const value of ['', '   ']) {
        await dialog.nameInput.fill(value);
        await dialog.saveButton.click();
        await page.waitForTimeout(1500);
        await expect(dialog.dialog).toBeVisible();
      }
      await dialog.cancelButton.click();
      await expect(dialog.dialog).toBeHidden();
      await expect(catalog.tableRows).toHaveCount(before);
    });
  }

  test('[High] TC-PROD-POS-15, POS-16 Create, edit and delete a supplier', { tag: ['@admin', '@high', '@products', '@suppliers'] }, async ({ page, context, baseURL }) => {
    const suppliers = new SuppliersPage(page);
    const name = qaName('Supplier');
    created.suppliers.push(name);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: suppliers.url });
    for (const header of ['Supplier', 'Phone', 'Email', 'Status', 'Actions']) {
      await expect(columnHeader(page, header)).toBeVisible({ timeout: 15000 });
    }

    await suppliers.openAddSupplier();
    const form = suppliers.entryDialog;
    await expect(form.dialog.getByRole('button', { name: /country code \+91/i })).toBeVisible();
    await form.nameInput.fill(name);
    await form.fillField('Contact person', 'QA Contact');
    await form.fillField('Phone', '9876543210');
    await form.fillField('Email', 'qa.supplier@example.com');
    await form.fillField('GSTIN', '29ABCDE1234F1Z5');
    await form.fillField('Address', 'QA Street 1');
    await form.fillField('Notes', 'QA notes');
    await form.save();
    await expect(suppliers.getRow(name)).toContainText('+919876543210');
    await expect(suppliers.getRow(name)).toContainText('qa.supplier@example.com');

    await suppliers.getRow(name).getByRole('menuitem', { name: 'Edit' }).click();
    await form.fillField('Phone', '9876543211');
    await form.save();
    await expect(suppliers.getRow(name)).toContainText('+919876543211');

    await suppliers.deleteSupplier(name);
    await page.reload();
    await expect(suppliers.addSupplierButton).toBeVisible({ timeout: 20000 });
    await page.waitForTimeout(2000);
    await expect(suppliers.getRow(name)).toHaveCount(0);
  });

  test('[Medium] TC-PROD-NEG-05 Supplier needs a name and a phone number', { tag: ['@admin', '@medium', '@products', '@suppliers', '@validation'] }, async ({ page, context, baseURL }) => {
    const suppliers = new SuppliersPage(page);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: suppliers.url });
    await suppliers.openAddSupplier();
    await suppliers.entryDialog.saveButton.click();
    await expect(suppliers.entryDialog.fieldErrors).toHaveText(['Supplier name is required', 'Phone number is required']);
    await expect(suppliers.entryDialog.dialog).toBeVisible();
  });

  test('[Boundary] TC-PROD-BND-07, NEG-06 Supplier phone: 3 digits are refused, 10 are accepted', { tag: ['@admin', '@boundary', '@products', '@suppliers', '@validation'] }, async ({ page, context, baseURL }) => {
    const suppliers = new SuppliersPage(page);
    const form = suppliers.entryDialog;
    const phoneError = form.fieldErrors.filter({ hasText: 'Phone number must be exactly 10 digits' });
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: suppliers.url });
    await suppliers.openAddSupplier();
    // The app checks the phone length only after a name is entered.
    const name = qaName('Supplier');
    created.suppliers.push(name);
    await form.nameInput.fill(name);
    await form.fillField('Phone', '123');
    await form.saveButton.click();
    await expect(phoneError).toBeVisible();
    await expect(form.dialog).toBeVisible();
    await form.fillField('Phone', '9876543210');
    await form.save();
    await expect(suppliers.getRow(name)).toContainText('+919876543210');
  });

  for (const [digits, phone] of [['9', '987654321'], ['11', '98765432101']]) {
    test(`[Boundary] TC-PROD-BND-08 Supplier phone with ${digits} digits should be refused`, { tag: ['@admin', '@boundary', '@products', '@suppliers', '@validation', '@known-defect'] }, async ({ page, context, baseURL }) => {
      const suppliers = new SuppliersPage(page);
      const form = suppliers.entryDialog;
      const name = qaName('Supplier');
      created.suppliers.push(name);
      await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: suppliers.url });
      await suppliers.openAddSupplier();
      await form.nameInput.fill(name);
      await form.fillField('Phone', phone);
      await form.saveButton.click();
      await page.waitForTimeout(3000);
      await runKnownDefect(`A supplier is saved with a ${digits}-digit phone, although the rule is exactly 10 digits`, async () => {
        await expect(suppliers.getRow(name)).toHaveCount(0);
      });
    });
  }

  test('[Medium] TC-PROD-NEG-06 Invalid supplier email is rejected', { tag: ['@admin', '@medium', '@products', '@suppliers', '@validation'] }, async ({ page, context, baseURL }) => {
    const suppliers = new SuppliersPage(page);
    const form = suppliers.entryDialog;
    const name = qaName('Supplier');
    created.suppliers.push(name);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: suppliers.url });
    await suppliers.openAddSupplier();
    await form.nameInput.fill(name);
    await form.fillField('Phone', '9876543210');
    await form.fillField('Email', 'user@');
    await form.saveButton.click();
    await expect(form.fieldErrors).toHaveCount(1);
    await expect(form.dialog).toBeVisible();
  });

  test('[Medium] TC-PROD-NEG-06 Invalid supplier GSTIN should be rejected', { tag: ['@admin', '@medium', '@products', '@suppliers', '@validation', '@known-defect'] }, async ({ page, context, baseURL }) => {
    const suppliers = new SuppliersPage(page);
    const form = suppliers.entryDialog;
    const name = qaName('Supplier');
    created.suppliers.push(name);
    await openAs({ page, context, baseURL }, { role: 'admin', branchId: BRANCH, path: suppliers.url });
    await suppliers.openAddSupplier();
    await form.nameInput.fill(name);
    await form.fillField('Phone', '9876543210');
    await form.fillField('GSTIN', 'ABC123');
    await form.saveButton.click();
    await page.waitForTimeout(3000);
    await runKnownDefect('A supplier is saved with GSTIN "ABC123" (a GSTIN has 15 characters)', async () => {
      await expect(suppliers.getRow(name)).toHaveCount(0);
    });
  });
});
