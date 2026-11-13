// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Plans & Setup - Facilities & Lockers page (/facilities).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class CreateFacilitiesLockersPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/facilities';

    // ==========================================
    // 1. Navigation Cards (Plans & Setup Switcher)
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
    this.showPrevCardsButton = page.getByRole('button', { name: /show previous cards/i })
      .or(page.locator('button[aria-label="Show previous cards"]'));
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i })
      .or(page.locator('button[aria-label="Show next cards"]'));

    // ==========================================
    // 2. Primary Header Action Controls
    // Priority: getByRole > getByLabel
    // ==========================================
    this.addFacilityButton = page.getByRole('button', { name: 'Add facility' })
      .or(page.locator('button[aria-label="Add facility"]'));

    // ==========================================
    // 3. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search facility...')
      .or(page.getByRole('textbox', { name: /search facility/i }));
    this.facilitySearchScopeTab = page.getByRole('tab', { name: 'Facility', exact: true })
      .or(page.locator('button[aria-label="Facility search"]'));
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));

    // ==========================================
    // 4. DataGrid & Table Elements
    // Priority: getByRole
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderType = page.getByRole('columnheader', { name: /^type$/i });
    this.colHeaderNumber = page.getByRole('columnheader', { name: /^number$/i });
    this.colHeaderLabel = page.getByRole('columnheader', { name: /^label$/i });
    this.colHeaderBank = page.getByRole('columnheader', { name: /^bank$/i });
    this.colHeaderAvailability = page.getByRole('columnheader', { name: /availability/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /^status$/i });
    this.colHeaderOccupiedBy = page.getByRole('columnheader', { name: /occupied by/i });
    this.colHeaderRate = page.getByRole('columnheader', { name: /^rate$/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.deleteButtons = page.getByRole('menuitem', { name: 'Delete' })
      .or(page.locator('button[aria-label="Delete"]'));

    // ==========================================
    // 5. Create / Edit Facility Modal Dialog & Form Fields
    // ==========================================
    this.facilityDialog = page.getByRole('dialog')
      .filter({ hasText: /facility|create facility|edit facility/i });
    this.facilityDialogCloseButton = this.facilityDialog.getByRole('button', { name: /close/i })
      .or(this.facilityDialog.locator('button[aria-label="close"]'));

    this.facilityTypeCombobox = this.facilityDialog.locator('.MuiFormControl-root').filter({ hasText: /facility type/i }).locator('[role="combobox"]');
    this.lockerSetupCombobox = this.facilityDialog.locator('.MuiFormControl-root').filter({ hasText: /locker setup/i }).locator('[role="combobox"]');

    this.facilityNameInput = this.facilityDialog.locator('input[name="name"]');
    this.capacityInput = this.facilityDialog.locator('input[name="capacity"]');
    this.monthlyRateInput = this.facilityDialog.locator('input[name="pricing.monthlyRate"]');
    this.dailyRateInput = this.facilityDialog.locator('input[name="pricing.dailyRate"]');
    this.depositAmountInput = this.facilityDialog.locator('input[name="pricing.depositAmount"]');

    this.statusCombobox = this.facilityDialog.locator('.MuiFormControl-root').filter({ hasText: /status/i }).locator('[role="combobox"]');
    this.statusInput = this.facilityDialog.locator('input[name="status"]');

    this.tagsInput = this.facilityDialog.getByPlaceholder('Type and press Enter')
      .or(this.facilityDialog.locator('input[placeholder*="Enter"]'));
    this.notesInput = this.facilityDialog.locator('textarea[name="notes"]');

    this.cancelButton = this.facilityDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.saveButton = this.facilityDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.facilityDialog.locator('button[type="submit"]'));

    // ==========================================
    // 6. Delete Confirmation Dialog
    // ==========================================
    this.deleteDialog = page.getByRole('dialog')
      .filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });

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
   * Get table row locator filtered by facility number, label, or bank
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
   * Navigate to the Facilities & Lockers page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search facilities by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open the Add Facility dialog
   */
  async openAddFacility() {
    await this.addFacilityButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addFacilityButton.click();
    await this.facilityDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Fill and save a new facility/locker
   * @param {{
   *   name: string,
   *   capacity: number|string,
   *   monthlyRate?: number|string,
   *   dailyRate?: number|string,
   *   depositAmount?: number|string,
   *   notes?: string,
   *   tags?: string[]
   * }} facilityData
   */
  async createFacility({
    name,
    capacity,
    monthlyRate,
    dailyRate,
    depositAmount,
    notes,
    tags = []
  }) {
    await this.openAddFacility();
    await this.facilityNameInput.fill(name);
    await this.capacityInput.fill(String(capacity));

    if (monthlyRate !== undefined) {
      await this.monthlyRateInput.fill(String(monthlyRate));
    }
    if (dailyRate !== undefined) {
      await this.dailyRateInput.fill(String(dailyRate));
    }
    if (depositAmount !== undefined) {
      await this.depositAmountInput.fill(String(depositAmount));
    }
    if (notes) {
      await this.notesInput.fill(notes);
    }

    if (tags.length > 0) {
      for (const tag of tags) {
        await this.tagsInput.fill(tag);
        await this.tagsInput.press('Enter');
      }
    }

    await this.saveButton.click();
  }

  /**
   * Edit an existing facility
   * @param {string} identifier
   * @param {{ name?: string, capacity?: number|string, monthlyRate?: number|string, notes?: string }} updates
   */
  async editFacility(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.facilityDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (updates.name) {
      await this.facilityNameInput.clear();
      await this.facilityNameInput.fill(updates.name);
    }
    if (updates.capacity !== undefined) {
      await this.capacityInput.clear();
      await this.capacityInput.fill(String(updates.capacity));
    }
    if (updates.monthlyRate !== undefined) {
      await this.monthlyRateInput.clear();
      await this.monthlyRateInput.fill(String(updates.monthlyRate));
    }
    if (updates.notes !== undefined) {
      await this.notesInput.clear();
      await this.notesInput.fill(updates.notes);
    }

    await this.saveButton.click();
  }

  /**
   * Delete an existing facility
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteFacility(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier);
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (confirm) {
      await this.deleteConfirmButton.click();
    } else {
      await this.deleteCancelButton.click();
    }
  }

  /**
   * Switch between Plans & Setup workspace views via the top cards
   * @param {'membership' | 'service' | 'facility' | 'fees' | 'lockers'} view
   */
  async switchToCardView(view) {
    switch (view.toLowerCase()) {
      case 'membership':
        await this.membershipPlansCard.click();
        break;
      case 'service':
        await this.serviceSessionPlansCard.click();
        break;
      case 'facility':
        await this.facilityPlansCard.click();
        break;
      case 'fees':
      case 'charges':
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
  CreateFacilitiesLockersPage,
  FacilitiesPage: CreateFacilitiesLockersPage,
  FacilitiesLockersPage: CreateFacilitiesLockersPage
};

