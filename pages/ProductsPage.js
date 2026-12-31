// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Column header by its label. When the mouse is over a header the app adds
 * "Sort" and "column menu" buttons to its name, so an exact match is not reliable.
 * @param {import('@playwright/test').Page} page
 * @param {string} label
 */
const columnHeader = (page, label) => page.getByRole('columnheader', { name: new RegExp(`^${label}( Sort.*)?$`) });

/**
 * Page Object Model for ScoreFit Product Catalog sub-view (/products/catalog).
 */
class ProductCatalogPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/products/catalog';

    // =========================================================================
    // 1. Navigation Cards (View switcher)
    // Priority: getByTestId > getByRole
    // =========================================================================
    this.viewInventoryButton = page.getByRole('radio', { name: /^inventory/i });
    this.viewCatalogButton = page.getByRole('radio', { name: /^catalog/i });
    this.viewSuppliersButton = page.getByRole('radio', { name: /^suppliers/i });
    this.viewMovementsButton = page.getByRole('radio', { name: /^movements/i });
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i });

    // =========================================================================
    // 2. Tab & Entity Category Filters
    // =========================================================================
    // The app shows these as radios, e.g. "Products 9". The number is hidden when the list is empty.
    this.productsTab = page.getByRole('radio', { name: /^products(\s+\d+)?$/i });
    this.categoriesTab = page.getByRole('radio', { name: /^categories(\s+\d+)?$/i });
    this.brandsTab = page.getByRole('radio', { name: /^brands(\s+\d+)?$/i });

    // =========================================================================
    // 3. Search & Scope Controls
    // =========================================================================
    this.searchInput = page.getByPlaceholder('Search product...');
    this.searchProductScopeButton = page.getByRole('button', { name: 'Product search' })
      .or(page.getByRole('button', { name: /^product$/i }));
    this.searchGlobalScopeButton = page.getByRole('button', { name: 'Global search' })
      .or(page.getByRole('button', { name: /^global$/i }));

    // =========================================================================
    // 4. Primary Actions
    // =========================================================================
    this.addProductButton = page.getByRole('button', { name: /add product/i });
    this.addCategoryButton = page.getByRole('button', { name: /add category/i });
    this.addBrandButton = page.getByRole('button', { name: /add brand/i });

    // =========================================================================
    // 5. Data Table, Rows & Row Actions
    // =========================================================================
    this.table = page.locator('.MuiDataGrid-root, table');
    this.tableRows = page.locator('.MuiDataGrid-row, tbody tr');
    this.editButtons = this.tableRows.getByRole('menuitem', { name: 'Edit' });
    this.deleteButtons = this.tableRows.getByRole('menuitem', { name: 'Delete' });
    this.actionsColumnHeader = page.getByRole('columnheader', { name: 'Actions' });

    // =========================================================================
    // 6. Pagination Controls
    // =========================================================================
    this.rowsPerPageSelect = page.locator('.MuiTablePagination-select, [role="combobox"]').first();
    this.previousPageButton = page.getByRole('button', { name: 'Go to previous page' });
    this.nextPageButton = page.getByRole('button', { name: 'Go to next page' });

    // =========================================================================
    // 7. Add / Edit Product Modal Dialog
    // =========================================================================
    this.productModal = page.getByRole('dialog')
      .filter({ has: page.getByRole('heading', { name: /^(add|edit) product/i }) });
    this.fieldErrors = this.productModal.locator('.MuiFormHelperText-root.Mui-error');
    this.productModalTitle = this.productModal.locator('h1, h2, h3, h4, h5, h6, [class*="title" i]').first();

    // Default look preset options
    this.lookProteinButton = this.productModal.getByRole('button', { name: 'Protein', exact: true });
    this.lookApparelButton = this.productModal.getByRole('button', { name: 'Apparel', exact: true });
    this.lookBottleButton = this.productModal.getByRole('button', { name: 'Bottle', exact: true });
    this.lookSnacksButton = this.productModal.getByRole('button', { name: 'Snacks', exact: true });
    this.lookGearButton = this.productModal.getByRole('button', { name: 'Gear', exact: true });
    this.lookGenericButton = this.productModal.getByRole('button', { name: 'Generic', exact: true });

    // Form inputs
    this.productNameInput = this.productModal.locator('input[name="name"]');
    this.sellingPriceInput = this.productModal.locator('input[name="price"]');
    this.categoryInput = this.productModal.locator('input[name="categoryId"]')
      .or(this.productModal.getByRole('combobox', { name: /categor/i }))
      .or(this.productModal.getByLabel(/categor/i))
      .or(this.productModal.locator('#category-select, [aria-labelledby*="category"], [data-testid*="category"]'));
    this.brandInput = this.productModal.locator('input[name="brandId"]')
      .or(this.productModal.getByRole('combobox', { name: /brand/i }))
      .or(this.productModal.getByLabel(/brand/i))
      .or(this.productModal.locator('#brand-select, [aria-labelledby*="brand"], [data-testid*="brand"]'));
    this.lowStockThresholdInput = this.productModal.locator('input[name="lowStockThreshold"]');
    // The fields below are inside "More options". Call openMoreOptions() first.
    this.skuInput = this.productModal.locator('input[name="sku"]');
    this.barcodeInput = this.productModal.locator('input[name="barcode"]');
    this.hsnInput = this.productModal.locator('input[name="hsnCode"]');
    this.descriptionInput = this.productModal.locator('[name="description"]');
    this.trackStockSwitch = this.productModal.getByRole('switch', { name: /track stock/i });

    // Dialog action buttons
    this.changePhotoButton = this.productModal.getByRole('button', { name: 'Change Photo' });
    this.removePhotoButton = this.productModal.getByRole('button', { name: 'Remove Photo' });
    this.moreOptionsButton = this.productModal.getByRole('button', { name: 'More options' });
    this.cancelModalButton = this.productModal.getByRole('button', { name: 'Cancel' });
    this.closeModalButton = this.productModal.getByRole('button', { name: 'close' });
    this.saveProductButton = this.productModal.getByRole('button', { name: /save changes|save product|save/i })
      .or(this.productModal.locator('button[type="submit"]'));
    this.saveChangesButton = this.saveProductButton;

    // =========================================================================
    // 8. Delete Confirmation Dialog
    // =========================================================================
    this.deleteConfirmDialog = page.getByRole('dialog', { name: /^delete (product|category|brand|supplier)$/i });
    this.confirmDeleteButton = this.deleteConfirmDialog.getByRole('button', { name: 'Delete', exact: true });
    this.cancelDeleteButton = this.deleteConfirmDialog.getByRole('button', { name: 'Cancel', exact: true });
  }

  // ===========================================================================
  // Getters & Dynamic Row Locators
  // ===========================================================================

  /**
   * Get row by product name or SKU
   * @param {string} nameOrSku
   */
  getRow(nameOrSku) {
    return this.page.locator('.MuiDataGrid-row, tbody tr')
      .filter({ hasText: nameOrSku }).first();
  }

  /**
   * Get the Edit button for a specific product row
   * @param {string} productName
   */
  getEditButtonForRow(productName) {
    return this.getRow(productName).getByRole('menuitem', { name: 'Edit' });
  }

  /**
   * Get the Delete button for a specific product row
   * @param {string} productName
   */
  getDeleteButtonForRow(productName) {
    return this.getRow(productName).getByRole('menuitem', { name: 'Delete' });
  }

  // ===========================================================================
  // Action Methods
  // ===========================================================================

  /**
   * Navigate to Product Catalog
   */
  async goto() {
    await this.navigate(this.url);

    // If redirected to /products or /products/inventory, click Catalog tab
    if (!this.page.url().includes('catalog')) {
      const catalogBtn = this.page.getByTestId('products-view-catalog')
        .or(this.page.getByRole('button', { name: /catalog/i }))
        .or(this.page.getByRole('radio', { name: /catalog/i }))
        .or(this.page.locator('a[href*="catalog"]'));
      if (await catalogBtn.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await catalogBtn.first().click();
        await this.waitForAppReady();
      }
    }
    await this.addProductButton.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {});
  }

  /**
   * Search for a product by query
   * @param {string} query
   */
  async searchProduct(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open the Add Product modal dialog
   */
  async openAddProductModal() {
    await this.addProductButton.waitFor({ state: 'visible', timeout: 15000 });
    await this.addProductButton.click();
    await this.productModal.waitFor({ state: 'visible', timeout: 10000 });
  }

  /**
   * Expand "More options". The first click only moves focus away from the name field,
   * so repeat until the section reports that it is open.
   */
  async openMoreOptions() {
    await expect(async () => {
      if ((await this.moreOptionsButton.getAttribute('aria-expanded')) !== 'true') {
        await this.moreOptionsButton.click();
      }
      await expect(this.moreOptionsButton).toHaveAttribute('aria-expanded', 'true', { timeout: 1000 });
      await expect(this.skuInput).toBeVisible({ timeout: 1000 });
    }).toPass({ timeout: 15000 });
  }

  /**
   * Select a preset default look
   * @param {'Protein' | 'Apparel' | 'Bottle' | 'Snacks' | 'Gear' | 'Generic'} look
   */
  async selectDefaultLook(look) {
    await this.productModal.getByRole('img', { name: look, exact: true }).click();
  }

  /**
   * Choose an existing value, or add a new one, in the Category or Brand field.
   * Note: the app stores a new category or brand straight away, before the product is saved.
   * @param {import('@playwright/test').Locator} field
   * @param {string} value
   */
  async chooseOrAdd(field, value) {
    await field.click();
    await field.fill(value);
    const existing = this.page.getByRole('option', { name: value, exact: true });
    const addNew = this.page.getByRole('option', { name: `Add “${value}”`, exact: true });
    await existing.or(addNew).first().waitFor({ state: 'visible', timeout: 8000 });
    const isNew = (await existing.count()) === 0;
    await (isNew ? addNew : existing).first().click();
    await expect(field).toHaveValue(value);
    if (isNew) {
      // Let the new record finish saving, otherwise the list reopens and swallows the next click.
      await this.page.waitForTimeout(1500);
    }
    await expect(field).toHaveAttribute('aria-expanded', 'false', { timeout: 5000 });
  }

  /**
   * Select or add a category
   * @param {string} categoryName
   */
  async selectCategory(categoryName) {
    await this.chooseOrAdd(this.productModal.getByRole('combobox', { name: /categor/i }), categoryName);
  }

  /**
   * Select or add a brand
   * @param {string} brandName
   */
  async selectBrand(brandName) {
    await this.chooseOrAdd(this.productModal.getByRole('combobox', { name: /brand/i }), brandName);
  }

  /**
   * Fill out product form fields
   * @param {Object} details
   * @param {string} details.name
   * @param {number|string} details.price
   * @param {string} [details.category]
   * @param {string} [details.brand]
   * @param {number|string} [details.lowStockThreshold]
   * @param {string} [details.sku]
   * @param {string} [details.barcode]
   * @param {string} [details.hsnCode]
   * @param {string} [details.description]
   * @param {'Protein' | 'Apparel' | 'Bottle' | 'Snacks' | 'Gear' | 'Generic'} [details.defaultLook]
   */
  async fillProductForm({ name, price, category, brand, lowStockThreshold, sku, barcode, hsnCode, description, defaultLook }) {
    if (defaultLook) {
      await this.selectDefaultLook(defaultLook);
    }

    if (name) {
      await this.productNameInput.fill(name);
    }

    if (price !== undefined) {
      await this.sellingPriceInput.fill(String(price));
    }

    if (category) {
      await this.selectCategory(category);
    }
    if (brand) {
      await this.selectBrand(brand);
    }
    if (lowStockThreshold !== undefined) {
      await this.lowStockThresholdInput.fill(String(lowStockThreshold));
    }
    if (sku || barcode || hsnCode || description) {
      await this.openMoreOptions();
    }
    if (hsnCode) {
      await this.hsnInput.fill(hsnCode);
    }
    if (description) {
      await this.descriptionInput.fill(description);
    }
    if (sku) {
      await this.skuInput.fill(sku);
    }
    if (barcode) {
      await this.barcodeInput.fill(barcode);
    }
  }

  /**
   * Save the product currently open in the dialog. Fails if the dialog stays open.
   */
  async saveProduct() {
    await this.saveProductButton.click();
    await expect(this.productModal, 'Product dialog should close after a successful save').toBeHidden({ timeout: 15000 });
  }

  /**
   * Open the Products, Categories or Brands list
   * @param {'products' | 'categories' | 'brands'} list
   */
  async openList(list) {
    const tab = { products: this.productsTab, categories: this.categoriesTab, brands: this.brandsTab }[list];
    await tab.click();
    await expect(tab).toBeChecked();
    const header = { products: 'Product', categories: 'Category', brands: 'Brand' }[list];
    await expect(columnHeader(this.page, header)).toBeVisible({ timeout: 10000 });
  }

  /**
   * Create a product end-to-end
   * @param {Object} productData
   */
  async createProduct(productData) {
    await this.openAddProductModal();
    await this.fillProductForm(productData);
    await this.saveProduct();
  }

  /**
   * Edit an existing product by name
   * @param {string} productName
   * @param {Object} updateData
   */
  async editProduct(productName, updateData) {
    const editBtn = this.getEditButtonForRow(productName);
    await editBtn.waitFor({ state: 'visible', timeout: 10000 });
    await editBtn.click();
    await this.productModal.waitFor({ state: 'visible', timeout: 10000 });
    await this.fillProductForm(updateData);
    await this.saveProduct();
  }

  /**
   * Delete a product by name
   * @param {string} productName
   */
  async deleteProduct(productName) {
    const deleteBtn = this.getDeleteButtonForRow(productName);
    await deleteBtn.waitFor({ state: 'visible', timeout: 10000 });
    await deleteBtn.click();
    await this.deleteConfirmDialog.waitFor({ state: 'visible', timeout: 8000 });
    await this.confirmDeleteButton.click();
    await this.deleteConfirmDialog.waitFor({ state: 'hidden', timeout: 10000 });
    await expect(this.getRow(productName)).toHaveCount(0, { timeout: 10000 });
  }
}

/**
 * Page Object Model for ScoreFit Products domain (/products/inventory, /products/catalog).
 */
class ProductsPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    this.catalog = new ProductCatalogPage(page);

    // ==========================================
    // 1. Primary Page Actions & Header Controls
    // ==========================================
    this.addStockButton = page.getByRole('button', { name: /add stock/i })
      .or(page.locator('button[aria-label="Add stock"]'));
    this.addProductButton = page.getByRole('button', { name: /add product/i })
      .or(page.locator('button:has-text("Add Product"), button[aria-label*="Add Product" i]'));
    this.moreActionsButton = page.getByRole('button', { name: /more actions/i })
      .or(page.locator('button[aria-label="More actions"]'));

    // Sub-view Radio / Navigation Tabs
    this.inventoryTab = page.getByTestId('products-view-inventory')
      .or(page.getByRole('radio', { name: /inventory/i }));
    this.catalogTab = page.getByTestId('products-view-catalog')
      .or(page.getByRole('radio', { name: /catalog/i }));
    this.suppliersTab = page.getByTestId('products-view-suppliers')
      .or(page.getByRole('radio', { name: /suppliers/i }));
    this.movementsTab = page.getByTestId('products-view-movements')
      .or(page.getByRole('radio', { name: /movements/i }));

    // ==========================================
    // 2. Search & Search Type Tabs
    // ==========================================
    this.searchInput = page.getByPlaceholder(/search stock|search product/i)
      .or(page.getByRole('textbox', { name: /search/i }));
    this.stockSearchTab = page.getByRole('tab', { name: /stock/i, exact: false });
    this.globalSearchTab = page.getByRole('tab', { name: /global/i, exact: false });

    // ==========================================
    // 3. DataGrid & Inventory Table Elements
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"], table');
    this.tableRows = page.locator('.MuiDataGrid-row, table tbody tr, [role="row"]');
    this.tableCells = page.locator('.MuiDataGrid-cell, td, [role="gridcell"]');

    // Column Headers
    this.colHeaderProduct = page.getByRole('columnheader', { name: /^product$/i });
    this.colHeaderVariant = page.getByRole('columnheader', { name: /^variant$/i });
    this.colHeaderSellable = page.getByRole('columnheader', { name: /^sellable$/i });
    this.colHeaderOnHand = page.getByRole('columnheader', { name: /^on hand$/i });
    this.colHeaderAvgCost = page.getByRole('columnheader', { name: /^avg cost$/i });
    this.colHeaderStockValue = page.getByRole('columnheader', { name: /^stock value$/i });
    this.colHeaderSignal = page.getByRole('columnheader', { name: /^signal$/i });

    // Row Actions (3-dots menu)
    this.rowMoreButton = page.locator('button[aria-label="more"], [role="menuitem"][aria-label="more"]');

    // ==========================================
    // 4. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i });
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i });
    this.rowsPerPageSelect = page.getByRole('combobox', { name: /rows per page/i })
      .or(page.locator('.MuiTablePagination-select'));

    // ==========================================
    // 5. Add Stock Dialog Form Elements
    // ==========================================
    this.addStockDialog = page.getByRole('dialog');
    this.dialogTitle = page.getByRole('heading', { name: /add stock/i });

    this.selectSupplier = page.getByRole('combobox', { name: /supplier/i })
      .or(page.locator('[aria-labelledby*="supplier"], [role="combobox"]').first());
    this.inputReceiptDate = page.getByLabel(/receipt date/i)
      .or(page.locator('input[type="date"]'));
    this.inputBillNumber = page.getByLabel(/bill|reference number/i)
      .or(page.getByPlaceholder(/bill \/ reference number/i));
    this.inputNotes = page.getByLabel(/notes/i)
      .or(page.locator('textarea'));

    // Line Items Controls
    this.selectVariant = page.getByRole('combobox', { name: /variant/i })
      .or(page.locator('input[name*="variant"]').locator('..').locator('[role="combobox"]'));
    this.inputQuantity = page.getByLabel(/quantity/i)
      .or(page.locator('input[name*="quantity"], input[type="number"]').first());
    this.inputUnitCost = page.getByLabel(/unit cost/i)
      .or(page.locator('input[name*="cost"], input[name*="price"]').first());
    this.addLineButton = page.getByRole('button', { name: /add line/i });

    // Dialog Submit & Dismiss Buttons
    this.submitStockButton = page.getByRole('dialog').getByRole('button', { name: /add stock/i });
    this.closeDialogButton = page.getByRole('button', { name: /close/i });
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates to the Products & Inventory page.
   */
  async goto() {
    await this.navigate('/products/inventory');
  }

  /**
   * Navigates directly to the Product Catalog view.
   */
  async gotoCatalog() {
    await this.catalog.goto();
  }

  /**
   * Switch between sub-tabs (Inventory, Catalog, Suppliers, Movements).
   * @param {'inventory' | 'catalog' | 'suppliers' | 'movements'} view
   */
  async selectView(view) {
    switch (view.toLowerCase()) {
      case 'catalog':
        await this.catalogTab.click();
        break;
      case 'suppliers':
        await this.suppliersTab.click();
        break;
      case 'movements':
        await this.movementsTab.click();
        break;
      case 'inventory':
      default:
        await this.inventoryTab.click();
        break;
    }
    await this.waitForAppReady();
  }

  /**
   * Search stock or products by query.
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.fill(query);
    await this.page.keyboard.press('Enter');
    await this.waitForAppReady();
  }

  /**
   * Opens the Add Stock modal.
   */
  async openAddStockModal() {
    await this.addStockButton.click();
    await expect(this.addStockDialog).toBeVisible({ timeout: 10000 });
  }

  /**
   * Submits stock receipt entry.
   * @param {Object} stockData
   * @param {string} [stockData.supplier]
   * @param {string} [stockData.billNumber]
   * @param {number|string} stockData.quantity
   * @param {number|string} [stockData.unitCost]
   * @param {string} [stockData.notes]
   */
  async addStock(stockData) {
    await this.openAddStockModal();

    if (stockData.billNumber) {
      await this.inputBillNumber.fill(stockData.billNumber);
    }

    if (stockData.quantity !== undefined) {
      await this.inputQuantity.fill(String(stockData.quantity));
    }

    if (stockData.unitCost !== undefined) {
      await this.inputUnitCost.fill(String(stockData.unitCost));
    }

    if (stockData.notes) {
      await this.inputNotes.fill(stockData.notes);
    }

    await this.submitStockButton.click();
    await this.waitForAppReady();
  }

  /**
   * Retrieve a row from the stock table by index.
   * @param {number} index
   */
  getRowByIndex(index) {
    return this.tableRows.nth(index);
  }

  /**
   * Retrieve a row matching a product name.
   * @param {string | RegExp} name
   */
  getRowByProductName(name) {
    return this.tableRows.filter({ hasText: name });
  }

  // Delegate Catalog methods for convenience
  async createProduct(productData) {
    return this.catalog.createProduct(productData);
  }

  async editProduct(productName, updateData) {
    return this.catalog.editProduct(productName, updateData);
  }

  async deleteProduct(productName) {
    return this.catalog.deleteProduct(productName);
  }
}

/**
 * Page Object Model for the Create / Edit dialogs of categories, brands and suppliers.
 */
class CatalogEntryDialog extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: /^(create|edit) (category|brand|supplier)/i });
    this.nameInput = this.dialog.locator('input[name="name"]');
    this.saveButton = this.dialog.getByRole('button', { name: /^save/i });
    this.cancelButton = this.dialog.getByRole('button', { name: 'Cancel', exact: true });
    this.fieldErrors = this.dialog.locator('.MuiFormHelperText-root.Mui-error');
  }

  /**
   * Fill a labelled text field in the dialog
   * @param {string} label
   * @param {string} value
   */
  async fillField(label, value) {
    await this.dialog.getByRole('textbox', { name: label, exact: true }).fill(value);
  }

  /**
   * Save, and fail if the dialog stays open
   */
  async save() {
    await this.saveButton.click();
    await expect(this.dialog).toBeHidden({ timeout: 15000 });
  }
}

/**
 * Page Object Model for Suppliers (/products/suppliers).
 */
class SuppliersPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/products/suppliers';
    this.addSupplierButton = page.getByRole('button', { name: /add supplier/i });
    this.tableRows = page.locator('.MuiDataGrid-row');
    this.entryDialog = new CatalogEntryDialog(page);
    this.deleteDialog = page.getByRole('dialog', { name: 'Delete supplier' });
  }

  async goto() {
    await this.navigate(this.url);
  }

  /** @param {string} name */
  getRow(name) {
    return this.tableRows.filter({ hasText: name }).first();
  }

  async openAddSupplier() {
    await this.addSupplierButton.click();
    await expect(this.entryDialog.dialog).toBeVisible({ timeout: 10000 });
  }

  /** @param {string} name */
  async deleteSupplier(name) {
    await this.getRow(name).getByRole('menuitem', { name: 'Delete' }).click();
    await expect(this.deleteDialog).toContainText(name);
    await this.deleteDialog.getByRole('button', { name: 'Delete', exact: true }).click();
    await expect(this.getRow(name)).toHaveCount(0, { timeout: 10000 });
  }
}

module.exports = {
  CatalogEntryDialog,
  columnHeader,
  SuppliersPage,
  ProductsPage,
  ProductPage: ProductsPage,
  ProductCatalogPage,
};
