// @ts-check

/**
 * Page Object Model for ScoreFit Product Catalog
 * URL: https://scorefit-dev.web.app/products/catalog
 * Path: pages/Product-catalogPage.js
 */
class ProductCatalogPage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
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
    this.addProductButton = page.getByRole('button', { name: 'Add Product', exact: true });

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
    this.productModal = page.getByRole('dialog').filter({ hasText: /product/i });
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
    this.categoryInput = this.productModal.locator('input[name="categoryId"]');
    this.brandInput = this.productModal.locator('input[name="brandId"]');
    this.lowStockThresholdInput = this.productModal.locator('input[name="lowStockThreshold"]');
    this.skuInput = this.productModal.locator('input[name="sku"]');
    this.barcodeInput = this.productModal.locator('input[name="barcode"]');

    // Dialog action buttons
    this.changePhotoButton = this.productModal.getByRole('button', { name: 'Change Photo' });
    this.removePhotoButton = this.productModal.getByRole('button', { name: 'Remove Photo' });
    this.moreOptionsButton = this.productModal.getByRole('button', { name: 'More options' });
    this.cancelModalButton = this.productModal.getByRole('button', { name: 'Cancel' });
    this.closeModalButton = this.productModal.getByRole('button', { name: 'close' });
    this.saveProductButton = this.productModal.getByRole('button', { name: 'Save product' });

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
    await this.page.goto(this.url);
    await this.page.waitForLoadState('domcontentloaded');
    await this.addProductButton.waitFor({ state: 'visible', timeout: 20000 });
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

    await this.productNameInput.fill(name);
    await this.sellingPriceInput.fill(String(price));

    if (category) {
      await this.categoryInput.fill(category);
    }
    if (brand) {
      await this.brandInput.fill(brand);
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

module.exports = { ProductCatalogPage };
module.exports.ProductCatalogPage = ProductCatalogPage;
module.exports.default = ProductCatalogPage;

