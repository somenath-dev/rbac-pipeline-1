// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Memberships page (/members/memberships).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class MembershipsPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/members/memberships';

    // ==========================================
    // 1. Navigation Cards (View switcher)
    // Priority: getByTestId > getByRole
    // ==========================================
    this.membersViewButton = page.getByTestId('members-view-members')
      .or(page.getByRole('button', { name: /members directory, profiles and status/i }));
    this.membershipsViewButton = page.getByTestId('members-view-memberships')
      .or(page.getByRole('button', { name: /memberships active, expiring and paused/i }));

    // ==========================================
    // 2. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search subscription...')
      .or(page.getByRole('textbox', { name: /search subscription/i }));
    this.subscriptionSearchScopeButton = page.getByRole('button', { name: 'Subscription search' })
      .or(page.getByRole('tab', { name: /subscription/i }));
    this.globalSearchScopeButton = page.getByRole('button', { name: 'Global search' })
      .or(page.getByRole('tab', { name: /global/i }));

    // ==========================================
    // 3. Status Filter Tabs & Chips
    // Priority: getByRole
    // ==========================================
    this.allFilterTab = page.getByRole('button', { name: /^all\s+\d+/i })
      .or(page.getByRole('button', { name: /^all$/i }));
    this.activeFilterTab = page.getByRole('button', { name: /^active\s+\d+/i })
      .or(page.getByRole('button', { name: /^active$/i }));
    this.upcomingFilterTab = page.getByRole('button', { name: /^upcoming/i });
    this.expiredFilterTab = page.getByRole('button', { name: /^expired\s+\d+/i })
      .or(page.getByRole('button', { name: /^expired$/i }));
    this.cancelledFilterTab = page.getByRole('button', { name: /^cancelled\s+\d+/i })
      .or(page.getByRole('button', { name: /^cancelled$/i }));

    // ==========================================
    // 4. Primary Page Actions & Controls
    // ==========================================
    this.subscriptionSettingsButton = page.getByRole('button', { name: /subscription settings/i })
      .or(page.locator('button[aria-label="Subscription settings"]'));
    this.sortButton = page.getByRole('button', { name: /sort/i })
      .or(page.locator('button[aria-label="Sort"]'));

    // ==========================================
    // 5. DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"]');
    this.tableRows = page.locator('.MuiDataGrid-row, [role="row"]');
    this.tableCells = page.locator('.MuiDataGrid-cell, [role="gridcell"]');

    // Column Headers
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderCode = page.getByRole('columnheader', { name: /code/i });
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderStartDate = page.getByRole('columnheader', { name: /start date/i });
    this.colHeaderEndDate = page.getByRole('columnheader', { name: /end date/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Row Action Buttons
    this.viewOrderButtons = page.getByRole('button', { name: 'View order' })
      .or(page.locator('button[aria-label="View order"]'));
    this.editSubscriptionButtons = page.getByRole('button', { name: 'Edit subscription' })
      .or(page.locator('button[aria-label="Edit subscription"]'));
    this.rowMoreButtons = page.getByRole('button', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));

    // Row Action Menu Items
    this.viewDetailsMenuItem = page.getByRole('menuitem', { name: /view details/i });

    // ==========================================
    // 6. Pagination Controls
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
   * Get table row locator filtered by member name, phone or code
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row, [role="row"]')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'View order' action button for a specific row
   * @param {string} identifier
   */
  getViewOrderButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'View order' })
      .or(this.getRow(identifier).locator('button[aria-label="View order"]'));
  }

  /**
   * Get the 'Edit subscription' action button for a specific row
   * @param {string} identifier
   */
  getEditSubscriptionButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'Edit subscription' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit subscription"]'));
  }

  /**
   * Get the 'more' action menu button for a specific row
   * @param {string} identifier
   */
  getMoreButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'more' })
      .or(this.getRow(identifier).locator('button[aria-label="more"]'));
  }

  // ==========================================
  // Action Methods
  // ==========================================

  /**
   * Navigate to the Memberships page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search subscriptions by query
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
        await this.allFilterTab.click();
        break;
      case 'active':
        await this.activeFilterTab.click();
        break;
      case 'upcoming':
        await this.upcomingFilterTab.click();
        break;
      case 'expired':
        await this.expiredFilterTab.click();
        break;
      case 'cancelled':
        await this.cancelledFilterTab.click();
        break;
      default:
        throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open Subscription Settings dialog
   */
  async openSubscriptionSettings() {
    await this.subscriptionSettingsButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.subscriptionSettingsButton.click();
  }

  /**
   * Click View Order for a specific row
   * @param {string} identifier
   */
  async clickViewOrder(identifier) {
    const btn = this.getViewOrderButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Click Edit Subscription for a specific row
   * @param {string} identifier
   */
  async clickEditSubscription(identifier) {
    const btn = this.getEditSubscriptionButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Open the 'more' action menu for a specific row
   * @param {string} identifier
   */
  async clickMoreActions(identifier) {
    const btn = this.getMoreButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Open View Details from more action menu for a specific row
   * @param {string} identifier
   */
  async openRowDetails(identifier) {
    await this.clickMoreActions(identifier);
    await this.viewDetailsMenuItem.waitFor({ state: 'visible', timeout: 5000 });
    await this.viewDetailsMenuItem.click();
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

module.exports = { MembershipsPage };
module.exports.MembershipsPage = MembershipsPage;
module.exports.default = MembershipsPage;

