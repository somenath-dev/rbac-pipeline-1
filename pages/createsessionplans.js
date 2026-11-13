// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Plans & Setup - Service / Session Plans page (/session-plans).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class CreateSessionPlansPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/session-plans';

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
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i })
      .or(page.locator('button[aria-label="Show next cards"]'));

    // ==========================================
    // 2. Primary Header Action Controls
    // Priority: getByRole > getByLabel
    // ==========================================
    this.addServiceButton = page.getByRole('button', { name: 'Add Service' })
      .or(page.locator('button[aria-label="Add Service"]'));

    // ==========================================
    // 3. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search service...')
      .or(page.getByRole('textbox', { name: /search service/i }));
    this.serviceSearchScopeTab = page.getByRole('tab', { name: 'Service', exact: true })
      .or(page.locator('button[aria-label="Service search"]'));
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
    this.colHeaderService = page.getByRole('columnheader', { name: /service/i });
    this.colHeaderPrice = page.getByRole('columnheader', { name: /price/i });
    this.colHeaderValidity = page.getByRole('columnheader', { name: /validity/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.deleteButtons = page.getByRole('menuitem', { name: 'Delete' })
      .or(page.locator('button[aria-label="Delete"]'));

    // ==========================================
    // 6. Create / Edit Service Modal Dialog & Form Fields
    // ==========================================
    this.serviceDialog = page.getByRole('dialog')
      .filter({ hasText: /service|session/i });
    this.serviceDialogCloseButton = this.serviceDialog.getByRole('button', { name: /close/i })
      .or(this.serviceDialog.locator('button[aria-label="close"]'));

    this.serviceNameInput = this.serviceDialog.locator('input[name="name"]');
    this.sessionTypeInput = this.serviceDialog.locator('input[name="sessionType"]');
    this.sessionTypeCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /session type/i }).locator('[role="combobox"]');
    this.servicePriceInput = this.serviceDialog.locator('input[name="price"]');
    this.validityDaysInput = this.serviceDialog.locator('input[name="validityDays"]');

    this.assignmentInput = this.serviceDialog.locator('input[name="assignment"]');
    this.assignmentCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /trainer assignment/i }).locator('[role="combobox"]');

    this.membershipRequirementInput = this.serviceDialog.locator('input[name="membershipRequirement"]');
    this.membershipRequirementCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /membership required/i }).locator('[role="combobox"]');

    this.accessPolicyInput = this.serviceDialog.locator('input[name="accessPolicy"]');
    this.accessPolicyCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /gym access/i }).locator('[role="combobox"]');

    this.serviceTagsInput = this.serviceDialog.getByPlaceholder('Type and press Enter')
      .or(this.serviceDialog.locator('input[placeholder*="Enter"]'));

    this.includeSessionsCheckbox = this.serviceDialog.locator('label').filter({ hasText: /include sessions/i }).locator('input[type="checkbox"]');
    this.numberOfSessionsInput = this.serviceDialog.locator('input[name="numberOfClasses"]');

    this.trainerInput = this.serviceDialog.locator('input[name="trainerId"]');
    this.trainerCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /default trainer/i }).locator('[role="combobox"]');

    this.serviceDescriptionInput = this.serviceDialog.locator('textarea[name="description"]');
    this.serviceIsActiveCheckbox = this.serviceDialog.locator('label').filter({ hasText: /active/i }).locator('input[type="checkbox"]');

    this.serviceCancelButton = this.serviceDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.serviceSaveButton = this.serviceDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.serviceDialog.locator('button[type="submit"]'));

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
   * Get table row locator filtered by service name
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
   * Navigate to the Service / Session Plans page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search services by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Filter services by status chip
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
   * Open the Add Service dialog
   */
  async openAddService() {
    await this.addServiceButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addServiceButton.click();
    await this.serviceDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Fill and save a new service / session plan
   * @param {{
   *   name: string,
   *   price: number|string,
   *   validityDays: number|string,
   *   numberOfClasses?: number|string,
   *   description?: string,
   *   tags?: string[],
   *   isActive?: boolean
   * }} serviceData
   */
  async createServicePlan({
    name,
    price,
    validityDays,
    numberOfClasses,
    description,
    tags = [],
    isActive = true
  }) {
    await this.openAddService();
    await this.serviceNameInput.fill(name);
    await this.servicePriceInput.fill(String(price));
    await this.validityDaysInput.fill(String(validityDays));

    if (numberOfClasses !== undefined) {
      await this.numberOfSessionsInput.fill(String(numberOfClasses));
    }

    if (description) {
      await this.serviceDescriptionInput.fill(description);
    }

    if (tags.length > 0) {
      for (const tag of tags) {
        await this.serviceTagsInput.fill(tag);
        await this.serviceTagsInput.press('Enter');
      }
    }

    if (typeof isActive === 'boolean') {
      const isCurrentlyChecked = await this.serviceIsActiveCheckbox.isChecked();
      if (isCurrentlyChecked !== isActive) {
        await this.serviceIsActiveCheckbox.setChecked(isActive);
      }
    }

    await this.serviceSaveButton.click();
  }

  /**
   * Edit an existing service plan
   * @param {string} identifier
   * @param {{ name?: string, price?: number|string, validityDays?: number|string, isActive?: boolean }} updates
   */
  async editServicePlan(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.serviceDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (updates.name) {
      await this.serviceNameInput.clear();
      await this.serviceNameInput.fill(updates.name);
    }
    if (updates.price !== undefined) {
      await this.servicePriceInput.clear();
      await this.servicePriceInput.fill(String(updates.price));
    }
    if (updates.validityDays !== undefined) {
      await this.validityDaysInput.clear();
      await this.validityDaysInput.fill(String(updates.validityDays));
    }
    if (typeof updates.isActive === 'boolean') {
      const isCurrentlyChecked = await this.serviceIsActiveCheckbox.isChecked();
      if (isCurrentlyChecked !== updates.isActive) {
        await this.serviceIsActiveCheckbox.setChecked(updates.isActive);
      }
    }

    await this.serviceSaveButton.click();
  }

  /**
   * Delete an existing service plan
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteServicePlan(identifier, confirm = true) {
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
  CreateSessionPlansPage,
  SessionPlansPage: CreateSessionPlansPage
};

