// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Sales Orders page (/sales/orders).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class OrdersPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/sales/orders';

    // ==========================================
    // 1. Navigation Cards (Sales view switcher)
    // Priority: getByTestId > getByRole
    // ==========================================
    this.ordersViewButton = page.getByTestId('sales-view-orders')
      .or(page.getByRole('button', { name: /orders orders, dues and invoices/i }));
    this.membershipsViewButton = page.getByTestId('sales-view-memberships')
      .or(page.getByRole('button', { name: /memberships active, expiring and paused/i }));
    this.servicesViewButton = page.getByTestId('sales-view-services')
      .or(page.getByRole('button', { name: /services pt packs, passes and sessions/i }));
    this.facilityBookingsViewButton = page.getByTestId('sales-view-facility-bookings')
      .or(page.getByRole('button', { name: /facilities locker, court and room bookings/i }));

    // ==========================================
    // 2. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search order...')
      .or(page.getByRole('textbox', { name: /search order/i }));
    this.orderSearchScopeButton = page.getByRole('button', { name: 'Order search' })
      .or(page.getByRole('tab', { name: /order/i }));
    this.globalSearchScopeButton = page.getByRole('button', { name: 'Global search' })
      .or(page.getByRole('tab', { name: /global/i }));

    // ==========================================
    // 3. Status Filter Tabs & Chips
    // Priority: getByRole
    // ==========================================
    this.allStatusTab = page.getByRole('button', { name: /^all\s+\d+/i })
      .or(page.getByRole('button', { name: /^all$/i }));
    this.completedStatusTab = page.getByRole('button', { name: /^completed\s+\d+/i })
      .or(page.getByRole('button', { name: /^completed$/i }));
    this.paymentDueStatusTab = page.getByRole('button', { name: /^payment due/i });
    this.cancelledStatusTab = page.getByRole('button', { name: /^cancelled\s+\d+/i })
      .or(page.getByRole('button', { name: /^cancelled$/i }));
    this.draftStatusTab = page.getByRole('button', { name: /^draft/i });

    // ==========================================
    // 4. Date / Period Filter Chips
    // Priority: getByRole
    // ==========================================
    this.todayPeriodButton = page.getByRole('button', { name: /^today$/i });
    this.thisMonthPeriodButton = page.getByRole('button', { name: /^this month$/i });
    this.allTimePeriodButton = page.getByRole('button', { name: /^all time$/i });

    // ==========================================
    // 5. Primary Page Actions & Controls
    // Priority: getByTestId > getByRole
    // ==========================================
    this.exportButton = page.getByTestId('orders-export')
      .or(page.getByRole('button', { name: /export csv/i }));
    this.sortButton = page.getByRole('button', { name: /sort/i })
      .or(page.locator('button[aria-label="Sort"]'));

    // ==========================================
    // 6. DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"]');
    this.tableRows = page.locator('.MuiDataGrid-row, [role="row"]');
    this.tableCells = page.locator('.MuiDataGrid-cell, [role="gridcell"]');

    // Column Headers
    this.colHeaderOrder = page.getByRole('columnheader', { name: /order/i });
    this.colHeaderDate = page.getByRole('columnheader', { name: /date/i });
    this.colHeaderCustomer = page.getByRole('columnheader', { name: /customer/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderAmount = page.getByRole('columnheader', { name: /amount/i });
    this.colHeaderItems = page.getByRole('columnheader', { name: /items/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Row Action Buttons
    this.downloadInvoiceButtons = page.getByRole('button', { name: 'Download Invoice' })
      .or(page.locator('button[aria-label="Download Invoice"]'));
    this.viewDetailsButtons = page.getByRole('button', { name: 'View Details' })
      .or(page.locator('button[aria-label="View Details"]'));

    // ==========================================
    // 7. Order Details Drawer
    // ==========================================
    this.orderDrawer = page.locator('.MuiDrawer-root, [role="dialog"]').last();
    this.drawerCloseButton = this.orderDrawer.getByRole('button', { name: 'Close order' })
      .or(this.orderDrawer.locator('button[aria-label="Close order"]'));
    this.drawerViewInvoiceButton = this.orderDrawer.getByRole('button', { name: /view invoice/i })
      .or(this.orderDrawer.locator('button[aria-label="View invoice"]'));
    this.drawerMoreActionsButton = this.orderDrawer.getByRole('button', { name: 'More actions' })
      .or(this.orderDrawer.locator('button[aria-label="More actions"]'));
    this.drawerOpenFullPageButton = this.orderDrawer.getByRole('button', { name: 'Open full page' })
      .or(this.orderDrawer.locator('button[aria-label="Open full page"]'));
    this.drawerCopyOrderIdButton = this.orderDrawer.getByRole('button', { name: 'Copy Order id' })
      .or(this.orderDrawer.locator('button[aria-label="Copy Order id"]'));
    this.drawerCopyInvoiceIdButton = this.orderDrawer.getByRole('button', { name: 'Copy Invoice id' })
      .or(this.orderDrawer.locator('button[aria-label="Copy Invoice id"]'));

    // ==========================================
    // 8. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i })
      .or(page.locator('button[aria-label="Go to previous page"]'));
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i })
      .or(page.locator('button[aria-label="Go to next page"]'));
    this.rowsPerPageSelect = page.locator('.MuiTablePagination-select, [role="combobox"]').first();
  }

  // ==========================================
  // Dynamic Row & Element Getters
  // ==========================================

  /**
   * Get table row locator filtered by order number, invoice number, or customer name
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row, [role="row"]')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'View Details' action button for a specific row
   * @param {string} identifier
   */
  getViewDetailsButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'View Details' })
      .or(this.getRow(identifier).locator('button[aria-label="View Details"]'));
  }

  /**
   * Get the 'Download Invoice' action button for a specific row
   * @param {string} identifier
   */
  getDownloadInvoiceButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'Download Invoice' })
      .or(this.getRow(identifier).locator('button[aria-label="Download Invoice"]'));
  }

  /**
   * Get the Order link/button for a specific row (e.g. "Order #00074")
   * @param {string} identifier
   */
  getOrderNumberButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: /^order\s+#\d+/i });
  }

  /**
   * Get the Invoice link/button for a specific row (e.g. "Invoice #00074")
   * @param {string} identifier
   */
  getInvoiceNumberButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: /^invoice\s+#\d+/i });
  }

  // ==========================================
  // Action Methods
  // ==========================================

  /**
   * Navigate to the Sales Orders page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search orders by query (e.g. customer name, order number, invoice number)
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter orders by status tab/chip
   * @param {'all' | 'completed' | 'due' | 'cancelled' | 'draft'} status
   */
  async filterByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':
        await this.allStatusTab.click();
        break;
      case 'completed':
        await this.completedStatusTab.click();
        break;
      case 'due':
      case 'payment due':
        await this.paymentDueStatusTab.click();
        break;
      case 'cancelled':
        await this.cancelledStatusTab.click();
        break;
      case 'draft':
        await this.draftStatusTab.click();
        break;
      default:
        throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter orders by date range period
   * @param {'today' | 'this_month' | 'all_time'} period
   */
  async filterByPeriod(period) {
    switch (period.toLowerCase()) {
      case 'today':
        await this.todayPeriodButton.click();
        break;
      case 'this_month':
      case 'this month':
        await this.thisMonthPeriodButton.click();
        break;
      case 'all_time':
      case 'all time':
        await this.allTimePeriodButton.click();
        break;
      default:
        throw new Error(`Unknown period filter: "${period}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Export orders table to CSV
   */
  async exportOrders() {
    await this.exportButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.exportButton.click();
  }

  /**
   * Click View Details button for a row to open the order summary drawer
   * @param {string} identifier
   */
  async openOrderDetails(identifier) {
    const btn = this.getViewDetailsButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.orderDrawer.waitFor({ state: 'visible', timeout: 10000 });
  }

  /**
   * Close the currently open order summary drawer
   */
  async closeOrderDrawer() {
    if (await this.drawerCloseButton.isVisible().catch(() => false)) {
      await this.drawerCloseButton.click();
      await this.orderDrawer.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
    }
  }

  /**
   * Click Download Invoice button for a specific row
   * @param {string} identifier
   */
  async downloadInvoice(identifier) {
    const btn = this.getDownloadInvoiceButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Pagination - Navigate to next page
   */
  async goToNextPage() {
    await this.nextPageButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.nextPageButton.click();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Pagination - Navigate to previous page
   */
  async goToPreviousPage() {
    await this.prevPageButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.prevPageButton.click();
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { OrdersPage };
module.exports.OrdersPage = OrdersPage;
module.exports.default = OrdersPage;

