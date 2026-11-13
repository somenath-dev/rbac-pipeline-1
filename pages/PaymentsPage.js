// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Payments Workspace - Payments page (/payments-workspace/payments).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class PaymentsPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/payments-workspace/payments';

    // ==========================================
    // 1. Navigation Cards (Payments view switcher)
    // Priority: getByTestId > getByRole
    // ==========================================
    this.workspaceContainer = page.getByTestId('payments-workspace');
    this.paymentsViewButton = page.getByTestId('sales-view-payments')
      .or(page.getByRole('radio', { name: /payments cash, upi and card payments/i }));
    this.couponsViewButton = page.getByTestId('sales-view-coupons')
      .or(page.getByRole('radio', { name: /coupons discount codes for checkout/i }));

    // ==========================================
    // 2. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search payment...')
      .or(page.getByRole('textbox', { name: /search payment/i }));
    this.paymentSearchScopeTab = page.getByRole('tab', { name: 'Payment', exact: true })
      .or(page.locator('button[aria-label="Payment search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 3. Payment Method Filter Radio Buttons / Chips
    // Priority: getByRole
    // ==========================================
    this.allMethodFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.cashMethodFilter = page.getByRole('radio', { name: /^cash/i });
    this.upiMethodFilter = page.getByRole('radio', { name: /^upi/i });
    this.othersMethodFilter = page.getByRole('radio', { name: /^others/i });

    // ==========================================
    // 4. Time Range Filter Chips
    // Priority: getByTestId > getByRole
    // ==========================================
    this.paymentsRangeContainer = page.getByTestId('payments-range');
    this.todayRangeFilter = this.paymentsRangeContainer.getByRole('radio', { name: 'Today' })
      .or(page.getByRole('radio', { name: 'Today' }));
    this.thisMonthRangeFilter = this.paymentsRangeContainer.getByRole('radio', { name: 'This month' })
      .or(page.getByRole('radio', { name: 'This month' }));
    this.allTimeRangeFilter = this.paymentsRangeContainer.getByRole('radio', { name: 'All time' })
      .or(page.getByRole('radio', { name: 'All time' }));

    // ==========================================
    // 5. Primary Export Action
    // Priority: getByTestId > getByRole > getByLabel
    // ==========================================
    this.exportCsvButton = page.getByTestId('payments-export')
      .or(page.getByRole('button', { name: /export csv/i }))
      .or(page.locator('button[aria-label="Export CSV"]'));

    // ==========================================
    // 6. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderCustomer = page.getByRole('columnheader', { name: /customer/i });
    this.colHeaderAmount = page.getByRole('columnheader', { name: /amount/i });
    this.colHeaderDate = page.getByRole('columnheader', { name: /date/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderOrder = page.getByRole('columnheader', { name: /order/i });
    this.colHeaderMethod = page.getByRole('columnheader', { name: /method/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Row Action Buttons (Collections)
    this.viewInvoiceButtons = page.getByRole('menuitem', { name: 'View invoice' })
      .or(page.locator('button[aria-label="View invoice"]'));
    this.viewPaymentDetailsButtons = page.getByRole('menuitem', { name: 'View payment details' })
      .or(page.locator('button[aria-label="View payment details"]'));

    // In-row Order & Invoice Quick Links
    this.orderQuickLinks = page.locator('button[aria-label^="ORD"]');
    this.invoiceQuickLinks = page.locator('button[aria-label^="INV"]');

    // ==========================================
    // 7. Payment Details Drawer
    // ==========================================
    this.paymentDetailsDrawer = page.locator('.MuiDrawer-root, [role="dialog"]')
      .filter({ hasText: /payment details/i });
    this.drawerCloseButton = this.paymentDetailsDrawer.getByRole('button', { name: /close/i })
      .or(this.paymentDetailsDrawer.locator('button[aria-label="close"]'));

    // ==========================================
    // 8. Invoice Modal / Dialog
    // ==========================================
    this.invoiceDialog = page.getByRole('dialog')
      .filter({ hasText: /invoice/i });
    this.invoiceCloseButton = this.invoiceDialog.getByRole('button', { name: /close/i })
      .or(this.invoiceDialog.locator('button[aria-label="close"]'));

    // ==========================================
    // 9. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i })
      .or(page.locator('button[aria-label="Go to previous page"]'));
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i })
      .or(page.locator('button[aria-label="Go to next page"]'));
    this.rowsPerPageSelect = page.locator('.MuiTablePagination-select, [role="combobox"]').last();
  }

  // ==========================================
  // Dynamic Row & Element Getters
  // ==========================================

  /**
   * Get table row locator filtered by customer name, phone, order id, or invoice id
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'View invoice' action button for a specific row
   * @param {string} identifier
   */
  getViewInvoiceButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View invoice' })
      .or(this.getRow(identifier).locator('button[aria-label="View invoice"]'));
  }

  /**
   * Get the 'View payment details' action button for a specific row
   * @param {string} identifier
   */
  getViewPaymentDetailsButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View payment details' })
      .or(this.getRow(identifier).locator('button[aria-label="View payment details"]'));
  }

  /**
   * Get the Order link button for a specific row (e.g. Order #00074)
   * @param {string} identifier
   */
  getOrderLinkForRow(identifier) {
    return this.getRow(identifier).locator('button[aria-label^="ORD"]');
  }

  /**
   * Get the Invoice link button for a specific row (e.g. Invoice #00074)
   * @param {string} identifier
   */
  getInvoiceLinkForRow(identifier) {
    return this.getRow(identifier).locator('button[aria-label^="INV"]');
  }

  /**
   * Get column sort button by column header name
   * @param {string} colName
   */
  getSortButtonForColumn(colName) {
    return this.page.getByRole('columnheader', { name: new RegExp(colName, 'i') })
      .locator('button[aria-label="Sort"]');
  }

  /**
   * Get column menu button by column header name
   * @param {string} colName
   */
  getColumnMenuButton(colName) {
    return this.page.locator(`button[aria-label="${colName} column menu"]`);
  }

  // ==========================================
  // Action Methods
  // ==========================================

  /**
   * Navigate to the Payments page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search payments by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter payments by method chip
   * @param {'all' | 'cash' | 'upi' | 'others'} method
   */
  async filterByMethod(method) {
    switch (method.toLowerCase()) {
      case 'all':
        await this.allMethodFilter.click();
        break;
      case 'cash':
        await this.cashMethodFilter.click();
        break;
      case 'upi':
        await this.upiMethodFilter.click();
        break;
      case 'others':
        await this.othersMethodFilter.click();
        break;
      default:
        throw new Error(`Unknown method filter: "${method}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter payments by time range
   * @param {'today' | 'this_month' | 'all_time'} range
   */
  async filterByRange(range) {
    switch (range.toLowerCase().replace(/[\s-]/g, '_')) {
      case 'today':
        await this.todayRangeFilter.click();
        break;
      case 'this_month':
        await this.thisMonthRangeFilter.click();
        break;
      case 'all_time':
        await this.allTimeRangeFilter.click();
        break;
      default:
        throw new Error(`Unknown range filter: "${range}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click Export CSV button
   */
  async exportCsv() {
    await this.exportCsvButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.exportCsvButton.click();
  }

  /**
   * Open Payment details drawer for a specific row
   * @param {string} identifier
   */
  async openPaymentDetails(identifier) {
    const btn = this.getViewPaymentDetailsButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.paymentDetailsDrawer.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Close Payment details drawer
   */
  async closePaymentDetails() {
    if (await this.drawerCloseButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await this.drawerCloseButton.click();
    } else {
      await this.page.keyboard.press('Escape');
    }
  }

  /**
   * Open Invoice modal for a specific row
   * @param {string} identifier
   */
  async openInvoice(identifier) {
    const btn = this.getViewInvoiceButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.invoiceDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Close Invoice modal
   */
  async closeInvoice() {
    if (await this.invoiceCloseButton.isVisible({ timeout: 2000 }).catch(() => false)) {
      await this.invoiceCloseButton.click();
    } else {
      await this.page.keyboard.press('Escape');
    }
  }

  /**
   * Switch between Payments workspace views
   * @param {'payments' | 'coupons'} view
   */
  async switchWorkspaceView(view) {
    switch (view.toLowerCase()) {
      case 'payments':
        await this.paymentsViewButton.click();
        break;
      case 'coupons':
        await this.couponsViewButton.click();
        break;
      default:
        throw new Error(`Unknown workspace view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { PaymentsPage };

