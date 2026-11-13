// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Sales Memberships page (/sales/memberships).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class SellMembershipsPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/sales/memberships';

    // ==========================================
    // 1. Navigation Cards (Sales view switcher)
    // Priority: getByTestId > getByRole
    // ==========================================
    this.salesWorkspace = page.getByTestId('sales-workspace');
    this.ordersViewButton = page.getByTestId('sales-view-orders')
      .or(page.getByRole('radio', { name: /orders orders, dues and invoices/i }));
    this.membershipsViewButton = page.getByTestId('sales-view-memberships')
      .or(page.getByRole('radio', { name: /memberships active, expiring and paused/i }));
    this.servicesViewButton = page.getByTestId('sales-view-services')
      .or(page.getByRole('radio', { name: /services pt packs, passes and sessions/i }));
    this.facilityBookingsViewButton = page.getByTestId('sales-view-facility-bookings')
      .or(page.getByRole('radio', { name: /facilities locker, court and room bookings/i }));
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i })
      .or(page.locator('button[aria-label="Show next cards"]'));

    // ==========================================
    // 2. Primary Header Action Controls
    // ==========================================
    this.subscriptionSettingsButton = page.getByRole('button', { name: 'Subscription settings' })
      .or(page.locator('button[aria-label="Subscription settings"]'));

    // ==========================================
    // 3. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search subscription...')
      .or(page.getByRole('textbox', { name: /search subscription/i }));
    this.subscriptionSearchScopeTab = page.getByRole('tab', { name: 'Subscription', exact: true })
      .or(page.locator('button[aria-label="Subscription search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 4. Status Filter Radio Buttons / Chips
    // Priority: getByRole
    // ==========================================
    this.allStatusTab = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.activeStatusTab = page.getByRole('radio', { name: /^active\s+\d+/i })
      .or(page.getByRole('radio', { name: /^active$/i }));
    this.upcomingStatusTab = page.getByRole('radio', { name: /^upcoming/i });
    this.expiredStatusTab = page.getByRole('radio', { name: /^expired\s+\d+/i })
      .or(page.getByRole('radio', { name: /^expired$/i }));
    this.cancelledStatusTab = page.getByRole('radio', { name: /^cancelled\s+\d+/i })
      .or(page.getByRole('radio', { name: /^cancelled$/i }));

    // ==========================================
    // 5. DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderCode = page.getByRole('columnheader', { name: /code/i });
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderStartDate = page.getByRole('columnheader', { name: /start date/i });
    this.colHeaderEndDate = page.getByRole('columnheader', { name: /end date/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.viewOrderButtons = page.getByRole('menuitem', { name: 'View order' })
      .or(page.locator('button[aria-label="View order"]'));
    this.editSubscriptionButtons = page.getByRole('menuitem', { name: 'Edit subscription' })
      .or(page.locator('button[aria-label="Edit subscription"]'));
    this.moreActionButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    // ==========================================
    // 6. Action Menu Popover (from 'more' button)
    // ==========================================
    this.actionMenu = page.locator('[role="menu"], .MuiMenu-root');
    this.menuItemViewDetails = page.getByRole('menuitem', { name: 'View details' });

    // ==========================================
    // 7. Pagination Controls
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
   * Get table row locator filtered by member name, phone, code or plan name
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'View order' action button for a specific row
   * @param {string} identifier
   */
  getViewOrderButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View order' })
      .or(this.getRow(identifier).locator('button[aria-label="View order"]'));
  }

  /**
   * Get the 'Edit subscription' action button for a specific row
   * @param {string} identifier
   */
  getEditSubscriptionButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Edit subscription' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit subscription"]'));
  }

  /**
   * Get the 'more' action button for a specific row
   * @param {string} identifier
   */
  getMoreButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'more' })
      .or(this.getRow(identifier).locator('button[aria-label="more"]'));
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
   * Navigate to the Sales Memberships page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search memberships by subscriber name, phone, code, or plan
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter subscriptions by status chip
   * @param {'all' | 'active' | 'upcoming' | 'expired' | 'cancelled'} status
   */
  async filterByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':
        await this.allStatusTab.click();
        break;
      case 'active':
        await this.activeStatusTab.click();
        break;
      case 'upcoming':
        await this.upcomingStatusTab.click();
        break;
      case 'expired':
        await this.expiredStatusTab.click();
        break;
      case 'cancelled':
        await this.cancelledStatusTab.click();
        break;
      default:
        throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Click 'View order' for a specific membership record
   * @param {string} identifier
   */
  async viewOrder(identifier) {
    const btn = this.getViewOrderButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Click 'Edit subscription' for a specific membership record
   * @param {string} identifier
   */
  async editSubscription(identifier) {
    const btn = this.getEditSubscriptionButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Open the 'more' overflow menu for a specific membership record
   * @param {string} identifier
   */
  async openMoreMenu(identifier) {
    const btn = this.getMoreButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.actionMenu.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * View details of a membership record via the 'more' menu
   * @param {string} identifier
   */
  async viewDetails(identifier) {
    await this.openMoreMenu(identifier);
    await this.menuItemViewDetails.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemViewDetails.click();
  }

  /**
   * Open Subscription Settings dialog/view
   */
  async openSubscriptionSettings() {
    await this.subscriptionSettingsButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.subscriptionSettingsButton.click();
  }

  /**
   * Switch Sales view tab
   * @param {'orders' | 'memberships' | 'services' | 'facilities'} view
   */
  async switchView(view) {
    switch (view.toLowerCase()) {
      case 'orders':
        await this.ordersViewButton.click();
        break;
      case 'memberships':
        await this.membershipsViewButton.click();
        break;
      case 'services':
        await this.servicesViewButton.click();
        break;
      case 'facilities':
        await this.facilityBookingsViewButton.click();
        break;
      default:
        throw new Error(`Unknown view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }
}

module.exports = { SellMembershipsPage };

