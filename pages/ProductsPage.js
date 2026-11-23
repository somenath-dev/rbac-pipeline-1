// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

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
    this.viewInventoryButton = page.getByTestId('products-view-inventory')
      .or(page.getByRole('button', { name: /inventory/i }));
    this.viewCatalogButton = page.getByTestId('products-view-catalog')
      .or(page.getByRole('button', { name: /catalog/i }));
    this.viewSuppliersButton = page.getByTestId('products-view-suppliers')
      .or(page.getByRole('button', { name: /suppliers/i }));
    this.viewMovementsButton = page.getByTestId('products-view-movements')
      .or(page.getByRole('button', { name: /movements/i }));
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i });

    // =========================================================================
    // 2. Tab & Entity Category Filters
    // =========================================================================
    this.productsTab = page.getByRole('button', { name: /^products\s+\d+/i })
      .or(page.getByRole('button', { name: /^products$/i }));
    this.categoriesTab = page.getByRole('button', { name: /^categories\s+\d+/i })
      .or(page.getByRole('button', { name: /^categories$/i }));
    this.brandsTab = page.getByRole('button', { name: /^brands\s+\d+/i })
      .or(page.getByRole('button', { name: /^brands$/i }));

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
    this.addProductButton = page.getByRole('button', { name: /add product/i })
      .or(page.locator('button:has-text("Add Product"), button[aria-label*="Add Product" i]'));

    // =========================================================================
    // 5. Data Table, Rows & Row Actions
    // =========================================================================
    this.table = page.locator('.MuiDataGrid-root, table');
    this.tableRows = page.locator('.MuiDataGrid-row, tbody tr');
    this.editButtons = page.getByRole('button', { name: 'Edit' });
    this.deleteButtons = page.getByRole('button', { name: 'Delete' });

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
      .or(page.locator('.MuiDialog-root, [role="dialog"], .MuiDrawer-paper'))
      .filter({ hasText: /product/i });
    this.productModalTitle = this.productModal.locator('h1, h2, h3, h4, h5, h6, [class*="title" i]').first();

    // Default look preset options
    this.lookProteinButton = this.productModal.getByRole('button', { name: 'Protein', exact: true });
    this.lookApparelButton = this.productModal.getByRole('button', { name: 'Apparel', exact: true });
    this.lookBottleButton = this.productModal.getByRole('button', { name: 'Bottle', exact: true });
    this.lookSnacksButton = this.productModal.getByRole('button', { name: 'Snacks', exact: true });
    this.lookGearButton = this.productModal.getByRole('button', { name: 'Gear', exact: true });
    this.lookGenericButton = this.productModal.getByRole('button', { name: 'Generic', exact: true });

    // Form inputs
    this.productNameInput = this.productModal.locator('input[name="name"]')
      .or(this.productModal.getByRole('textbox', { name: /^name/i }))
      .or(this.productModal.getByLabel(/^name/i));
    this.sellingPriceInput = this.productModal.locator('input[name="price"]')
      .or(this.productModal.getByRole('textbox', { name: /price/i }))
      .or(this.productModal.getByLabel(/price/i))
      .or(this.productModal.locator('input[name*="price"], input[type="number"]'));
    this.categoryInput = this.productModal.locator('input[name="categoryId"]')
      .or(this.productModal.getByRole('combobox', { name: /categor/i }))
      .or(this.productModal.getByLabel(/categor/i))
      .or(this.productModal.locator('#category-select, [aria-labelledby*="category"], [data-testid*="category"]'));
    this.brandInput = this.productModal.locator('input[name="brandId"]')
      .or(this.productModal.getByRole('combobox', { name: /brand/i }))
      .or(this.productModal.getByLabel(/brand/i))
      .or(this.productModal.locator('#brand-select, [aria-labelledby*="brand"], [data-testid*="brand"]'));
    this.lowStockThresholdInput = this.productModal.locator('input[name="lowStockThreshold"]');
    this.skuInput = this.productModal.locator('input[name="sku"]');
    this.barcodeInput = this.productModal.locator('input[name="barcode"]');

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
    this.deleteConfirmDialog = page.getByRole('dialog').filter({ hasText: /delete product/i });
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
      .filter({ hasText: new RegExp(nameOrSku, 'i') }).first();
  }

  /**
   * Get the Edit button for a specific product row
   * @param {string} productName
   */
  getEditButtonForRow(productName) {
    return this.getRow(productName).getByRole('button', { name: 'Edit' });
  }

  /**
   * Get the Delete button for a specific product row
   * @param {string} productName
   */
  getDeleteButtonForRow(productName) {
    return this.getRow(productName).getByRole('button', { name: 'Delete' });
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
   * Select a preset default look
   * @param {'Protein' | 'Apparel' | 'Bottle' | 'Snacks' | 'Gear' | 'Generic'} look
   */
  async selectDefaultLook(look) {
    const btn = this.productModal.getByRole('button', { name: new RegExp(`^${look}$`, 'i') });
    if (await btn.isVisible().catch(() => false)) {
      await btn.click();
    }
  }

  /**
   * Select a category from dropdown or input
   * @param {string} categoryName
   */
  async selectCategory(categoryName) {
    const catField = this.categoryInput.first();
    if (await catField.isVisible({ timeout: 3000 }).catch(() => false)) {
      await catField.click();
      await this.page.waitForTimeout(500);

      const option = this.page.getByRole('option', { name: new RegExp(categoryName, 'i') })
        .or(this.page.locator('.MuiAutocomplete-option, .MuiMenuItem-root, [role="option"]').filter({ hasText: new RegExp(categoryName, 'i') }))
        .or(this.page.locator('.MuiAutocomplete-option, .MuiMenuItem-root, [role="option"]').first());

      if (await option.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await option.first().click();
      } else {
        await catField.fill(categoryName);
        await this.page.keyboard.press('Enter').catch(() => {});
      }
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Select a brand from dropdown or input
   * @param {string} brandName
   */
  async selectBrand(brandName) {
    const brandField = this.brandInput.first();
    if (await brandField.isVisible({ timeout: 3000 }).catch(() => false)) {
      await brandField.click();
      await this.page.waitForTimeout(500);

      const option = this.page.getByRole('option', { name: new RegExp(brandName, 'i') })
        .or(this.page.locator('.MuiAutocomplete-option, .MuiMenuItem-root, [role="option"]').filter({ hasText: new RegExp(brandName, 'i') }))
        .or(this.page.locator('.MuiAutocomplete-option, .MuiMenuItem-root, [role="option"]').first());

      if (await option.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await option.first().click();
      } else {
        await brandField.fill(brandName);
        await this.page.keyboard.press('Enter').catch(() => {});
      }
      await this.page.waitForTimeout(300);
    }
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
   * @param {'Protein' | 'Apparel' | 'Bottle' | 'Snacks' | 'Gear' | 'Generic'} [details.defaultLook]
   */
  async fillProductForm({ name, price, category, brand, lowStockThreshold, sku, barcode, defaultLook }) {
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
    if (sku) {
      await this.skuInput.fill(sku);
    }
    if (barcode) {
      await this.barcodeInput.fill(barcode);
    }
  }

  /**
   * Save the product currently open in the dialog
   */
  async saveProduct() {
    await this.saveProductButton.click();
    try {
      await this.productModal.waitFor({ state: 'hidden', timeout: 10000 });
    } catch {
      await this.page.waitForTimeout(1500);
    }
    await this.page.waitForTimeout(500);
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
    await this.deleteConfirmDialog.waitFor({ state: 'hidden', timeout: 8000 });
    await this.page.waitForTimeout(500);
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

module.exports = {
  ProductsPage,
  ProductPage: ProductsPage,
  ProductCatalogPage,
};
