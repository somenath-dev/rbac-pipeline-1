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
    this.refundsViewButton = page.getByTestId('sales-view-refunds')
      .or(page.getByRole('radio', { name: /refunds give money back/i }));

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
    // 8b. Order Summary Drawer & Correct Sale / Refund Modal
    // ==========================================
    this.orderSummaryDialog = page.locator('[role="dialog"], .MuiDrawer-paper')
      .filter({ hasText: /order summary/i }).first();
    this.orderSummaryCloseButton = this.orderSummaryDialog.locator('button[aria-label="Close order"]')
      .or(this.orderSummaryDialog.getByRole('button', { name: /close/i })).first();
    this.orderSummaryMoreActionsButton = this.orderSummaryDialog.locator('button[aria-label="More actions"]')
      .or(this.orderSummaryDialog.getByRole('button', { name: /more actions/i })).first();
    this.orderSummaryActionMenu = page.locator('[role="menu"], .MuiMenu-list');
    this.menuItemEditNotes = this.orderSummaryActionMenu.getByRole('menuitem', { name: /edit notes/i });
    this.menuItemCorrectSale = this.orderSummaryActionMenu.getByRole('menuitem', { name: /correct sale/i });

    this.correctSaleDialog = page.getByRole('dialog')
      .filter({ hasText: /correct sale/i }).last();
    this.correctSaleNotesInput = this.correctSaleDialog.locator('textarea').first();
    this.correctSaleConfirmButton = this.correctSaleDialog.getByRole('button', { name: /confirm correction/i }).first();
    this.correctSaleCloseButton = this.correctSaleDialog.getByRole('button', { name: /^close$/i }).first();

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
   * @param {string | RegExp | import('@playwright/test').Locator} identifier
   */
  getRow(identifier) {
    if (typeof identifier === 'object' && identifier !== null && !(identifier instanceof RegExp) && identifier.first) {
      return identifier;
    }
    const pattern = identifier instanceof RegExp
      ? identifier
      : new RegExp(String(identifier).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return this.dataGrid.locator('.MuiDataGrid-row').filter({ hasText: pattern }).first();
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
   * Get the Order link button for a specific row (e.g. Order #00138 / aria-label="ORD...")
   * @param {string | RegExp | import('@playwright/test').Locator} identifier
   */
  getOrderLinkForRow(identifier) {
    return this.getRow(identifier).locator('button[aria-label^="ORD"], button:has-text("#")');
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
    await this.dismissBannerIfPresent();
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Clear Payments search input
   */
  async clearSearch() {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.page.waitForTimeout(600);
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
   * @param {'payments' | 'coupons' | 'refunds'} view
   */
  async switchWorkspaceView(view) {
    switch (view.toLowerCase()) {
      case 'payments':
        await this.paymentsViewButton.click();
        break;
      case 'coupons':
        await this.couponsViewButton.click();
        break;
      case 'refunds':
        await this.refundsViewButton.click();
        break;
      default:
        throw new Error(`Unknown workspace view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click the Order number link starting with # (e.g. Order #00138) on a row to open Order Summary.
   * @param {string | RegExp | import('@playwright/test').Locator} identifier
   */
  async openOrderSummary(identifier) {
    const orderLink = this.getOrderLinkForRow(identifier).first();
    await orderLink.waitFor({ state: 'visible', timeout: 10000 });
    await orderLink.click();
    await expect(this.orderSummaryDialog).toBeVisible({ timeout: 10000 });
    return this.orderSummaryDialog;
  }

  /**
   * Open the three-dot More actions menu inside the open Order Summary dialog.
   */
  async openOrderSummaryMoreActions() {
    await expect(this.orderSummaryDialog).toBeVisible({ timeout: 10000 });
    await expect(this.orderSummaryMoreActionsButton).toBeVisible({ timeout: 8000 });
    await this.orderSummaryMoreActionsButton.click();
    await expect(this.orderSummaryActionMenu.first()).toBeVisible({ timeout: 5000 });
  }

  /**
   * From Order Summary's three-dot menu, select "Correct sale" to open the Correct Sale modal.
   */
  async openCorrectSaleFromOrderSummary() {
    await this.openOrderSummaryMoreActions();
    await expect(this.menuItemCorrectSale.first()).toBeVisible({ timeout: 5000 });
    await this.menuItemCorrectSale.first().click();
    await expect(this.correctSaleDialog).toBeVisible({ timeout: 10000 });
    return this.correctSaleDialog;
  }

  /**
   * Confirms the refund/correction inside the open Correct Sale dialog and waits for Order refunded state.
   * @param {{ notes?: string }} [options]
   */
  async confirmSaleCorrection({ notes } = {}) {
    await expect(this.correctSaleDialog).toBeVisible({ timeout: 10000 });
    if (notes && (await this.correctSaleNotesInput.isVisible({ timeout: 1000 }).catch(() => false))) {
      await this.correctSaleNotesInput.fill(notes);
    }
    await expect(this.correctSaleConfirmButton).toBeEnabled({ timeout: 8000 });
    await this.correctSaleConfirmButton.click();
    await expect(this.correctSaleDialog).toBeHidden({ timeout: 20000 });
    await this.waitForAppReady();
    await expect(this.orderSummaryDialog).toContainText(/order refunded/i, { timeout: 15000 });
  }

  /**
   * Closes the open Order Summary dialog cleanly.
   */
  async closeOrderSummary() {
    if (await this.orderSummaryDialog.isVisible({ timeout: 1500 }).catch(() => false)) {
      if (await this.orderSummaryCloseButton.isVisible({ timeout: 1500 }).catch(() => false)) {
        await this.orderSummaryCloseButton.click();
      } else {
        await this.page.keyboard.press('Escape');
      }
      await expect(this.orderSummaryDialog).toBeHidden({ timeout: 8000 }).catch(() => {});
    }
  }
}

module.exports = { PaymentsPage };

