// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Sales Services & Session Packs page (/sales/services).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class ServicePage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/sales/services';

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
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i });

    // ==========================================
    // 2. Primary Header Action Controls
    // ==========================================
    this.scanSessionQRButton = page.getByRole('button', { name: 'Scan session QR' })
      .or(page.locator('button[aria-label="Scan session QR"]'));

    // ==========================================
    // 3. Search & Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search member session...')
      .or(page.getByRole('textbox', { name: /search member session/i }));
    this.sessionSearchScopeButton = page.getByRole('button', { name: 'Member Session search' })
      .or(page.getByRole('tab', { name: /member session/i }));
    this.globalSearchScopeButton = page.getByRole('button', { name: 'Global search' })
      .or(page.getByRole('tab', { name: /global/i }));
    this.serviceTypeSelect = page.locator('.MuiSelect-select, [role="combobox"]').first();

    // ==========================================
    // 4. Status Filter Tabs & Chips
    // Priority: getByRole
    // ==========================================
    this.allStatusTab = page.getByRole('button', { name: /^all\s+\d+/i })
      .or(page.getByRole('button', { name: /^all$/i }));
    this.activeStatusTab = page.getByRole('button', { name: /^active\s+\d+/i })
      .or(page.getByRole('button', { name: /^active$/i }));
    this.upcomingStatusTab = page.getByRole('button', { name: /^upcoming/i });
    this.expiredStatusTab = page.getByRole('button', { name: /^expired\s+\d+/i })
      .or(page.getByRole('button', { name: /^expired$/i }));

    // ==========================================
    // 5. DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"]');
    this.tableRows = page.locator('.MuiDataGrid-row, [role="row"]');
    this.tableCells = page.locator('.MuiDataGrid-cell, [role="gridcell"]');

    // Column Headers
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderTrainer = page.getByRole('columnheader', { name: /trainer/i });
    this.colHeaderRedeemed = page.getByRole('columnheader', { name: /redeemed/i });
    this.colHeaderExpiry = page.getByRole('columnheader', { name: /expiry/i });
    this.colHeaderValidUntil = page.getByRole('columnheader', { name: /valid until/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Row Action Buttons
    this.editSessionPackButtons = page.getByRole('button', { name: 'Edit session pack' })
      .or(page.locator('button[aria-label="Edit session pack"]'));
    this.viewSessionPackButtons = page.getByRole('button', { name: 'View session pack' })
      .or(page.locator('button[aria-label="View session pack"]'));
    this.viewPassButtons = page.getByRole('button', { name: 'View pass' })
      .or(page.locator('button[aria-label="View pass"]'));
    this.redeemButtons = page.getByRole('button', { name: 'Redeem', exact: true })
      .or(page.locator('button:has-text("Redeem")'));

    // ==========================================
    // 6. Edit Session Pack Modal Dialog
    // ==========================================
    this.editModal = page.getByRole('dialog').filter({ hasText: /edit session pack/i });
    this.editModalStartDateButton = this.editModal.getByRole('button', { name: /choose date/i });
    this.editModalTrainerCombobox = this.editModal.getByRole('combobox', { name: /trainer/i });
    this.editModalCancelButton = this.editModal.getByRole('button', { name: 'Cancel', exact: true });
    this.editModalSaveButton = this.editModal.getByRole('button', { name: 'Save', exact: true });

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
   * Get table row locator filtered by member name, phone or plan name
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row, [role="row"]')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'Edit session pack' action button for a specific row
   * @param {string} identifier
   */
  getEditButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'Edit session pack' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit session pack"]'));
  }

  /**
   * Get the 'View session pack' or 'View pass' action button for a specific row
   * @param {string} identifier
   */
  getViewButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: /view session pack|view pass/i })
      .or(this.getRow(identifier).locator('button[aria-label*="view" i]'));
  }

  /**
   * Get the 'Redeem' action button for a specific row
   * @param {string} identifier
   */
  getRedeemButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'Redeem', exact: true })
      .or(this.getRow(identifier).locator('button:has-text("Redeem")'));
  }

  // ==========================================
  // Action Methods
  // ==========================================

  /**
   * Navigate to the Sales Services page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search member sessions by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter member sessions by status chip
   * @param {'all' | 'active' | 'upcoming' | 'expired'} status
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
      default:
        throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open the Scan Session QR dialog
   */
  async openScanSessionQR() {
    await this.scanSessionQRButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.scanSessionQRButton.click();
  }

  /**
   * Click Edit button for a specific row
   * @param {string} identifier
   */
  async clickRowEdit(identifier) {
    const btn = this.getEditButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.editModal.waitFor({ state: 'visible', timeout: 10000 });
  }

  /**
   * Click View button for a specific row
   * @param {string} identifier
   */
  async clickRowView(identifier) {
    const btn = this.getViewButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  /**
   * Click Redeem button for a specific row
   * @param {string} identifier
   */
  async clickRowRedeem(identifier) {
    const btn = this.getRedeemButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.page.waitForTimeout(1000);
  }

  /**
   * Edit a session pack's trainer in the modal dialog
   * @param {string} identifier
   * @param {Object} updateData
   * @param {string} [updateData.trainer]
   */
  async editSessionPack(identifier, { trainer } = {}) {
    await this.clickRowEdit(identifier);
    if (trainer) {
      await this.editModalTrainerCombobox.click();
      await this.page.waitForTimeout(400);
      const option = this.page.locator('[role="option"], li').filter({ hasText: new RegExp(trainer, 'i') }).first();
      await option.click();
    }
    await this.editModalSaveButton.click();
    await this.editModal.waitFor({ state: 'hidden', timeout: 8000 }).catch(() => {});
    await this.page.waitForTimeout(500);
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

module.exports = { ServicePage };
module.exports.ServicePage = ServicePage;
module.exports.ServicesPage = ServicePage;
module.exports.default = ServicePage;

