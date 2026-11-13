// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Plans & Setup - Facility Plans page (/facility-plans).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class CreateFacilityPlanPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/facility-plans';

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
    this.addFacilityPlanButton = page.getByRole('button', { name: 'Add Facility Plan' })
      .or(page.locator('button[aria-label="Add Facility Plan"]'));

    // ==========================================
    // 3. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search facility plan...')
      .or(page.getByRole('textbox', { name: /search facility plan/i }));
    this.facilityPlanSearchScopeTab = page.getByRole('tab', { name: 'Facility Plan', exact: true })
      .or(page.locator('button[aria-label="Facility Plan search"]'));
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
    this.colHeaderName = page.getByRole('columnheader', { name: /^name$/i });
    this.colHeaderPrice = page.getByRole('columnheader', { name: /^price$/i });
    this.colHeaderType = page.getByRole('columnheader', { name: /^type$/i });
    this.colHeaderValidity = page.getByRole('columnheader', { name: /validity/i });
    this.colHeaderMembership = page.getByRole('columnheader', { name: /membership/i });
    this.colHeaderAccess = page.getByRole('columnheader', { name: /access/i });
    this.colHeaderActive = page.getByRole('columnheader', { name: /active/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.deleteButtons = page.getByRole('menuitem', { name: 'Delete' })
      .or(page.locator('button[aria-label="Delete"]'));

    // ==========================================
    // 5. Create / Edit Facility Plan Modal Dialog & Form Fields
    // ==========================================
    this.facilityPlanDialog = page.getByRole('dialog')
      .filter({ hasText: /facility plan|create facility plan|edit facility plan/i });
    this.facilityPlanDialogCloseButton = this.facilityPlanDialog.getByRole('button', { name: /close/i })
      .or(this.facilityPlanDialog.locator('button[aria-label="close"]'));

    this.planNameInput = this.facilityPlanDialog.locator('input[name="name"]');
    this.facilityTypeInput = this.facilityPlanDialog.locator('input[name="facilityType"]');
    this.facilityTypeCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /facility type/i }).locator('[role="combobox"]');

    this.priceInput = this.facilityPlanDialog.locator('input[name="price"]');
    this.depositAmountInput = this.facilityPlanDialog.locator('input[name="depositAmount"]');
    this.validityDaysInput = this.facilityPlanDialog.locator('input[name="validityDays"]');

    this.deliveryTypeInput = this.facilityPlanDialog.locator('input[name="deliveryType"]');
    this.deliveryTypeCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /delivery type/i }).locator('[role="combobox"]');

    this.assignmentInput = this.facilityPlanDialog.locator('input[name="assignment"]');
    this.assignmentCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /asset assignment/i }).locator('[role="combobox"]');

    this.assigneeTypeInput = this.facilityPlanDialog.locator('input[name="assigneeType"]');

    this.membershipRequirementInput = this.facilityPlanDialog.locator('input[name="membershipRequirement"]');
    this.membershipRequirementCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /membership required/i }).locator('[role="combobox"]');

    this.accessPolicyInput = this.facilityPlanDialog.locator('input[name="accessPolicy"]');
    this.accessPolicyCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /gym access/i }).locator('[role="combobox"]');

    this.tagsInput = this.facilityPlanDialog.getByPlaceholder('Type and press Enter')
      .or(this.facilityPlanDialog.locator('input[placeholder*="Enter"]'));

    this.includeRedeemableUnitsCheckbox = this.facilityPlanDialog.locator('label').filter({ hasText: /include redeemable units/i }).locator('input[type="checkbox"]');
    this.descriptionInput = this.facilityPlanDialog.locator('textarea[name="description"]');
    this.isActiveCheckbox = this.facilityPlanDialog.locator('label').filter({ hasText: /active/i }).locator('input[type="checkbox"]');

    this.cancelButton = this.facilityPlanDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.saveButton = this.facilityPlanDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.facilityPlanDialog.locator('button[type="submit"]'));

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
   * Get table row locator filtered by facility plan name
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
   * Navigate to the Facility Plans page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search facility plans by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open the Add Facility Plan dialog
   */
  async openAddFacilityPlan() {
    await this.addFacilityPlanButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addFacilityPlanButton.click();
    await this.facilityPlanDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Fill and save a new facility plan
   * @param {{
   *   name: string,
   *   price: number|string,
   *   validityDays: number|string,
   *   depositAmount?: number|string,
   *   description?: string,
   *   tags?: string[],
   *   isActive?: boolean
   * }} planData
   */
  async createFacilityPlan({
    name,
    price,
    validityDays,
    depositAmount,
    description,
    tags = [],
    isActive = true
  }) {
    await this.openAddFacilityPlan();
    await this.planNameInput.fill(name);
    await this.priceInput.fill(String(price));
    await this.validityDaysInput.fill(String(validityDays));

    if (depositAmount !== undefined) {
      await this.depositAmountInput.fill(String(depositAmount));
    }

    if (description) {
      await this.descriptionInput.fill(description);
    }

    if (tags.length > 0) {
      for (const tag of tags) {
        await this.tagsInput.fill(tag);
        await this.tagsInput.press('Enter');
      }
    }

    if (typeof isActive === 'boolean') {
      const isCurrentlyChecked = await this.isActiveCheckbox.isChecked();
      if (isCurrentlyChecked !== isActive) {
        await this.isActiveCheckbox.setChecked(isActive);
      }
    }

    await this.saveButton.click();
  }

  /**
   * Edit an existing facility plan
   * @param {string} identifier
   * @param {{ name?: string, price?: number|string, validityDays?: number|string, depositAmount?: number|string, isActive?: boolean }} updates
   */
  async editFacilityPlan(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.facilityPlanDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (updates.name) {
      await this.planNameInput.clear();
      await this.planNameInput.fill(updates.name);
    }
    if (updates.price !== undefined) {
      await this.priceInput.clear();
      await this.priceInput.fill(String(updates.price));
    }
    if (updates.depositAmount !== undefined) {
      await this.depositAmountInput.clear();
      await this.depositAmountInput.fill(String(updates.depositAmount));
    }
    if (updates.validityDays !== undefined) {
      await this.validityDaysInput.clear();
      await this.validityDaysInput.fill(String(updates.validityDays));
    }
    if (typeof updates.isActive === 'boolean') {
      const isCurrentlyChecked = await this.isActiveCheckbox.isChecked();
      if (isCurrentlyChecked !== updates.isActive) {
        await this.isActiveCheckbox.setChecked(updates.isActive);
      }
    }

    await this.saveButton.click();
  }

  /**
   * Delete an existing facility plan
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteFacilityPlan(identifier, confirm = true) {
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
  CreateFacilityPlanPage,
  FacilityPlansPage: CreateFacilityPlanPage
};

