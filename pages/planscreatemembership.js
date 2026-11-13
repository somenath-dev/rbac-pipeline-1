// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Plans & Setup - Membership Plans page (/plans).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class PlansCreateMembershipPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/plans';

    // ==========================================
    // 1. Navigation Cards (Plans & Setup switcher)
    // Priority: getByTestId > getByRole
    // ==========================================
    this.membershipPlansCard = page.getByTestId('page-card-membership-plans')
      .or(page.getByRole('radio', { name: /membership plans/i }));
    this.serviceSessionPlansCard = page.getByTestId('page-card-service-session-plans')
      .or(page.getByRole('radio', { name: /service plans/i }));
    this.facilityPlansCard = page.getByTestId('page-card-facility-plans')
      .or(page.getByRole('radio', { name: /facility plans/i }));
    this.revenueFeesCard = page.getByTestId('page-card-revenue-fees')
      .or(page.getByRole('radio', { name: /charges/i }));
    this.lockerInventoryCard = page.getByTestId('page-card-locker-inventory')
      .or(page.getByRole('radio', { name: /facilities & lockers/i }));
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i })
      .or(page.locator('button[aria-label="Show next cards"]'));

    // ==========================================
    // 2. Primary Header Action Controls
    // Priority: getByRole > getByLabel
    // ==========================================
    this.addPlanButton = page.getByRole('button', { name: 'Add Plan' })
      .or(page.locator('button[aria-label="Add Plan"]'));

    // ==========================================
    // 3. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search plan...')
      .or(page.getByRole('textbox', { name: /search plan/i }));
    this.planSearchScopeTab = page.getByRole('tab', { name: 'Plan', exact: true })
      .or(page.locator('button[aria-label="Plan search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 4. Status Filter Radio Buttons / Chips
    // Priority: getByRole
    // ==========================================
    this.allStatusFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.activeStatusFilter = page.getByRole('radio', { name: /^active\s+\d+/i })
      .or(page.getByRole('radio', { name: /^active$/i }));
    this.inactiveStatusFilter = page.getByRole('radio', { name: /^inactive/i });

    // ==========================================
    // 5. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderPrice = page.getByRole('columnheader', { name: /price/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.deleteButtons = page.getByRole('menuitem', { name: 'Delete' })
      .or(page.locator('button[aria-label="Delete"]'));

    // ==========================================
    // 6. Create / Edit Plan Modal Dialog & Form Fields
    // ==========================================
    this.planDialog = page.getByRole('dialog')
      .filter({ hasText: /plan/i });
    this.planDialogCloseButton = this.planDialog.getByRole('button', { name: /close/i })
      .or(this.planDialog.locator('button[aria-label="close"]'));
    this.planNameInput = this.planDialog.locator('input[name="name"]');
    this.planDurationInput = this.planDialog.locator('input[name="duration"]');
    this.planPriceInput = this.planDialog.locator('input[name="price"]');
    this.planTagsInput = this.planDialog.getByPlaceholder('Type and press Enter')
      .or(this.planDialog.locator('input[placeholder*="Enter"]'));
    this.planIsActiveCheckbox = this.planDialog.locator('input[name="isActive"], input[type="checkbox"]');
    this.planCancelButton = this.planDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.planSaveButton = this.planDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.planDialog.locator('button[type="submit"]'));

    // ==========================================
    // 7. Delete Confirmation Dialog
    // ==========================================
    this.deleteDialog = page.getByRole('dialog')
      .filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });

    // ==========================================
    // 8. Pagination Controls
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
   * Get table row locator filtered by plan name or duration
   * @param {string} identifier
   */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
  }

  /**
   * Get the 'Edit' action button for a specific row
   * @param {string} identifier
   */
  getEditButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Edit' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit"]'));
  }

  /**
   * Get the 'Delete' action button for a specific row
   * @param {string} identifier
   */
  getDeleteButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Delete' })
      .or(this.getRow(identifier).locator('button[aria-label="Delete"]'));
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
   * Navigate to the Membership Plans page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search plans by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter plans by status chip
   * @param {'all' | 'active' | 'inactive'} status
   */
  async filterByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':
        await this.allStatusFilter.click();
        break;
      case 'active':
        await this.activeStatusFilter.click();
        break;
      case 'inactive':
        await this.inactiveStatusFilter.click();
        break;
      default:
        throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open the Add Plan dialog
   */
  async openAddPlan() {
    await this.addPlanButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addPlanButton.click();
    await this.planDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Fill and save a new membership plan
   * @param {{ name: string, duration: number|string, price: number|string, tags?: string[], isActive?: boolean }} planData
   */
  async createMembershipPlan({ name, duration, price, tags = [], isActive = true }) {
    await this.openAddPlan();
    await this.planNameInput.fill(name);
    await this.planDurationInput.fill(String(duration));
    await this.planPriceInput.fill(String(price));

    if (tags.length > 0) {
      for (const tag of tags) {
        await this.planTagsInput.fill(tag);
        await this.planTagsInput.press('Enter');
      }
    }

    if (typeof isActive === 'boolean') {
      const isCurrentlyChecked = await this.planIsActiveCheckbox.isChecked();
      if (isCurrentlyChecked !== isActive) {
        await this.planIsActiveCheckbox.setChecked(isActive);
      }
    }

    await this.planSaveButton.click();
  }

  /**
   * Edit an existing plan
   * @param {string} identifier
   * @param {{ name?: string, duration?: number|string, price?: number|string, isActive?: boolean }} updates
   */
  async editPlan(identifier, updates = {}) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.waitFor({ state: 'visible', timeout: 10000 });
    await editBtn.click();
    await this.planDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (updates.name) await this.planNameInput.fill(updates.name);
    if (updates.duration) await this.planDurationInput.fill(String(updates.duration));
    if (updates.price) await this.planPriceInput.fill(String(updates.price));
    if (typeof updates.isActive === 'boolean') {
      await this.planIsActiveCheckbox.setChecked(updates.isActive);
    }

    await this.planSaveButton.click();
  }

  /**
   * Delete plan for a specific row
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deletePlan(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier);
    await deleteBtn.waitFor({ state: 'visible', timeout: 10000 });
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (confirm) {
      await this.deleteConfirmButton.click();
    } else {
      await this.deleteCancelButton.click();
    }
  }

  /**
   * Switch card view in Plans & Setup
   * @param {'memberships' | 'services' | 'facilities' | 'fees' | 'lockers'} view
   */
  async switchCardView(view) {
    switch (view.toLowerCase()) {
      case 'memberships':
        await this.membershipPlansCard.click();
        break;
      case 'services':
        await this.serviceSessionPlansCard.click();
        break;
      case 'facilities':
        await this.facilityPlansCard.click();
        break;
      case 'fees':
        await this.revenueFeesCard.click();
        break;
      case 'lockers':
        await this.lockerInventoryCard.click();
        break;
      default:
        throw new Error(`Unknown card view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }
}

module.exports = {
  PlansCreateMembershipPage,
  PlansMembershipPage: PlansCreateMembershipPage
};

