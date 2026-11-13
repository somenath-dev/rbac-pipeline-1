// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Sales Facility Bookings page (/sales/facility-bookings).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class FacilityBookingsPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/sales/facility-bookings';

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
    // 2. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search facility booking...')
      .or(page.getByRole('textbox', { name: /search facility booking/i }));
    this.facilityBookingSearchScopeTab = page.getByRole('tab', { name: 'Facility booking', exact: true })
      .or(page.locator('button[aria-label="Facility booking search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 3. Status Filter Radio Buttons / Chips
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
    // 4. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderType = page.getByRole('columnheader', { name: /type/i });
    this.colHeaderFacility = page.getByRole('columnheader', { name: /facility/i });
    this.colHeaderAssignedLocker = page.getByRole('columnheader', { name: /assigned locker/i });
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderStart = page.getByRole('columnheader', { name: /start/i });
    this.colHeaderEnd = page.getByRole('columnheader', { name: /end/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderRent = page.getByRole('columnheader', { name: /rent/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderAction = page.getByRole('columnheader', { name: /action/i });

    // Table Row Action Buttons (Collections)
    this.extendViaPosButtons = page.getByRole('menuitem', { name: 'Extend via POS' })
      .or(page.locator('button[aria-label="Extend via POS"]'));
    this.releaseButtons = page.getByRole('menuitem', { name: 'Release' })
      .or(page.locator('button[aria-label="Release"]'));
    this.redeemUnitButtons = page.getByRole('menuitem', { name: 'Redeem unit' })
      .or(page.locator('button[aria-label="Redeem unit"]'));

    // ==========================================
    // 5. Release Modal Dialog
    // ==========================================
    this.releaseDialog = page.getByRole('dialog', { name: /release/i });
    this.releaseDialogCancelButton = this.releaseDialog.getByRole('button', { name: /cancel/i });
    this.releaseDialogConfirmButton = this.releaseDialog.getByRole('button', { name: /release|confirm/i });

    // ==========================================
    // 6. Redeem Unit Modal Dialog
    // ==========================================
    this.redeemDialog = page.getByRole('dialog').filter({ hasText: /redeem/i });
    this.redeemDialogCancelButton = this.redeemDialog.getByRole('button', { name: /cancel/i });
    this.redeemDialogConfirmButton = this.redeemDialog.getByRole('button', { name: /redeem|confirm/i });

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
   * Get table row locator filtered by member name, phone, locker number, or facility name
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'Extend via POS' action button for a specific row
   * @param {string} identifier
   */
  getExtendViaPosButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Extend via POS' })
      .or(this.getRow(identifier).locator('button[aria-label="Extend via POS"]'));
  }

  /**
   * Get the 'Release' action button for a specific row
   * @param {string} identifier
   */
  getReleaseButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Release' })
      .or(this.getRow(identifier).locator('button[aria-label="Release"]'));
  }

  /**
   * Get the 'Redeem unit' action button for a specific row
   * @param {string} identifier
   */
  getRedeemUnitButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Redeem unit' })
      .or(this.getRow(identifier).locator('button[aria-label="Redeem unit"]'));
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
   * Navigate to the Sales Facility Bookings page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search facility bookings by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter facility bookings by status chip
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
   * Click 'Extend via POS' for a specific facility booking
   * @param {string} identifier
   */
  async extendViaPos(identifier) {
    const btn = this.getExtendViaPosButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Release a facility booking (opens release dialog and confirms)
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async releaseBooking(identifier, confirm = true) {
    const btn = this.getReleaseButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.releaseDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (confirm) {
      await this.releaseDialogConfirmButton.click();
    } else {
      await this.releaseDialogCancelButton.click();
    }
  }

  /**
   * Redeem unit for a specific facility booking
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async redeemUnit(identifier, confirm = true) {
    const btn = this.getRedeemUnitButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    if (await this.redeemDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) {
        await this.redeemDialogConfirmButton.click();
      } else {
        await this.redeemDialogCancelButton.click();
      }
    }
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

module.exports = { FacilityBookingsPage };

