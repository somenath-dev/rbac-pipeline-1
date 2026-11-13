// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Products & Inventory page (/products/inventory).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class ProductPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // ==========================================
    // 1. Primary Page Actions & Header Controls
    // ==========================================
    this.addStockButton = page.getByRole('button', { name: /add stock/i })
      .or(page.locator('button[aria-label="Add stock"]'));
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
}

module.exports = { ProductPage };

