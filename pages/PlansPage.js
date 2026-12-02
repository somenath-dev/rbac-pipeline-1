// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Unified Plans & Setup Page Object — merges:
 *   - PlansCreateMembershipPage  (/plans)
 *   - CreateSessionPlansPage     (/session-plans)
 *
 * Covers Membership Plans and Service/Session Plans tabs.
 * Backward-compat exports alias all original class names.
 */
class PlansPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    // Default to membership plans; call gotoMembership() or gotoSession()
    this.membershipUrl = '/plans';
    this.sessionUrl = '/session-plans';
    this.facilityPlansUrl = '/facility-plans';
    this.url = this.membershipUrl;

    // ==========================================
    // 1. Navigation Cards (Plans & Setup Switcher)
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
    // 2. MEMBERSHIP PLANS controls
    // ==========================================
    this.addPlanButton = page.getByRole('button', { name: 'Add Plan' })
      .or(page.locator('button[aria-label="Add Plan"]'));
    this.membershipSearchInput = page.getByPlaceholder('Search plan...')
      .or(page.getByRole('textbox', { name: /search plan/i }));
    this.planSearchScopeTab = page.getByRole('tab', { name: 'Plan', exact: true })
      .or(page.locator('button[aria-label="Plan search"]'));

    this.membershipAllStatusFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.membershipActiveStatusFilter = page.getByRole('radio', { name: /^active\s+\d+/i })
      .or(page.getByRole('radio', { name: /^active$/i }));
    this.membershipInactiveStatusFilter = page.getByRole('radio', { name: /^inactive/i });

    this.planDialog = page.getByRole('dialog').filter({ hasText: /create plan|edit plan|plan name/i });
    this.planDialogCloseButton = this.planDialog.getByRole('button', { name: /close/i })
      .or(this.planDialog.locator('button[aria-label="close"]'));
    this.planNameInput = this.planDialog.locator('input[name="name"]');
    this.planDurationInput = this.planDialog.locator('input[name="duration"]');
    this.planPriceInput = this.planDialog.locator('input[name="price"]');
    this.planTagsInput = this.planDialog.getByPlaceholder('Type and press Enter')
      .or(this.planDialog.locator('input[placeholder*="Enter"]'));
    this.planIsActiveCheckbox = this.planDialog.locator('input[name="isActive"], input[type="checkbox"]').first();
    this.planCancelButton = this.planDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.planSaveButton = this.planDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.planDialog.locator('button[type="submit"]')).first();

    // ==========================================
    // 3. SESSION / SERVICE PLANS controls
    // ==========================================
    this.addServiceButton = page.getByRole('button', { name: 'Add Service' })
      .or(page.locator('button[aria-label="Add Service"]'));
    this.sessionSearchInput = page.getByPlaceholder('Search service...')
      .or(page.getByRole('textbox', { name: /search service/i }));
    this.serviceSearchScopeTab = page.getByRole('tab', { name: 'Service', exact: true })
      .or(page.locator('button[aria-label="Service search"]'));

    this.serviceAllStatusFilter = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.serviceActiveStatusFilter = page.getByRole('radio', { name: /^active\s+\d+/i })
      .or(page.getByRole('radio', { name: /^active$/i }));
    this.serviceInactiveStatusFilter = page.getByRole('radio', { name: /^inactive/i });

    this.serviceDialog = page.getByRole('dialog').filter({ hasText: /create service|edit service|service name/i });
    this.serviceDialogCloseButton = this.serviceDialog.getByRole('button', { name: /close/i })
      .or(this.serviceDialog.locator('button[aria-label="close"]'));
    this.serviceNameInput = this.serviceDialog.locator('input[name="name"]');
    this.serviceTypeCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /service type|session type/i }).locator('[role="combobox"]');
    this.sessionTypeCombobox = this.serviceTypeCombobox;
    this.serviceCategoryCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /category/i }).locator('[role="combobox"]');
    this.serviceRedeemableButton = this.serviceDialog.getByRole('button', { name: 'Redeemable', exact: true });
    this.serviceAssignableButton = this.serviceDialog.getByRole('button', { name: 'Assignable', exact: true });
    this.servicePaidButton = this.serviceDialog.getByRole('button', { name: 'Paid', exact: true });
    this.serviceFreeButton = this.serviceDialog.getByRole('button', { name: 'Free', exact: true });
    this.servicePriceInput = this.serviceDialog.locator('input[name="price"]');
    this.validityDaysInput = this.serviceDialog.locator('input[name="validityDays"]');
    this.sessionMinutesInput = this.serviceDialog.locator('input[name="sessionMinutes"]');
    this.assignmentCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /assign staff at sale|trainer assignment/i }).locator('[role="combobox"]');
    this.membershipRequirementCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /membership required/i }).locator('[role="combobox"]');
    this.accessPolicyCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /gym access/i }).locator('[role="combobox"]');
    this.serviceTagsInput = this.serviceDialog.getByPlaceholder('Type and press Enter')
      .or(this.serviceDialog.locator('input[placeholder*="Enter"]'));
    this.includeSessionsCheckbox = this.serviceDialog.locator('label').filter({ hasText: /include sessions/i }).locator('input[type="checkbox"]');
    this.numberOfSessionsInput = this.serviceDialog.locator('input[name="numberOfClasses"]');
    this.trainerCombobox = this.serviceDialog.locator('.MuiFormControl-root').filter({ hasText: /default staff|default trainer/i }).locator('[role="combobox"]');
    this.defaultStaffCombobox = this.trainerCombobox;
    this.serviceDescriptionInput = this.serviceDialog.locator('textarea[name="description"]');
    this.serviceIsActiveCheckbox = this.serviceDialog.locator('label').filter({ hasText: /active/i }).locator('input[type="checkbox"]').first();
    this.serviceCancelButton = this.serviceDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.serviceSaveButton = this.serviceDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.serviceDialog.locator('button[type="submit"]')).first();

    // ==========================================
    // 4. Shared: DataGrid, Search Scope, Pagination
    // ==========================================
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

    // Column Headers
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderService = page.getByRole('columnheader', { name: /service/i });
    this.colHeaderPrice = page.getByRole('columnheader', { name: /price/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });
    this.colHeaderValidity = page.getByRole('columnheader', { name: /validity/i });

    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.deleteButtons = page.getByRole('menuitem', { name: 'Delete' })
      .or(page.locator('button[aria-label="Delete"]'));

    this.deleteDialog = page.getByRole('dialog').filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });

    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i })
      .or(page.locator('button[aria-label="Go to previous page"]'));
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i })
      .or(page.locator('button[aria-label="Go to next page"]'));
    this.rowsPerPageSelect = page.locator('.MuiTablePagination-select, [role="combobox"]').last();
  }

  // ==========================================
  // Dynamic Row Getters
  // ==========================================

  /** @param {string} identifier */
  getRow(identifier) {
    const escaped = String(identifier).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(escaped, 'i') }).first();
  }

  /** @param {string} identifier */
  getEditButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Edit' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit"]'));
  }

  /** @param {string} identifier */
  getDeleteButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Delete' })
      .or(this.getRow(identifier).locator('button[aria-label="Delete"]'));
  }

  /** @param {string} colName */
  getSortButtonForColumn(colName) {
    return this.page.getByRole('columnheader', { name: new RegExp(colName, 'i') })
      .locator('button[aria-label="Sort"]');
  }

  /** @param {string} colName */
  getColumnMenuButton(colName) {
    return this.page.locator(`button[aria-label="${colName} column menu"]`);
  }

  // ==========================================
  // Navigation
  // ==========================================

  async goto() {
    await this.navigate(this.membershipUrl);
    await this.dismissBannerIfPresent();
    await this.membershipSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  async gotoMembership() {
    await this.navigate(this.membershipUrl);
    await this.dismissBannerIfPresent();
    await this.membershipSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  async gotoSession() {
    await this.navigate(this.sessionUrl);
    await this.dismissBannerIfPresent();
    await this.sessionSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * @param {'memberships'|'services'|'facilities'|'fees'|'lockers'} view
   */
  async switchCardView(view) {
    switch (view.toLowerCase()) {
      case 'memberships': await this.membershipPlansCard.click();     break;
      case 'services':    await this.serviceSessionPlansCard.click(); break;
      case 'facilities':  await this.facilityPlansCard.click();       break;
      case 'fees':        await this.revenueFeesCard.click();         break;
      case 'lockers':     await this.lockerInventoryCard.click();     break;
      default: throw new Error(`Unknown card view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  // Alias used in original files
  async switchToCardView(view) { return this.switchCardView(view); }

  // ==========================================
  // Membership Plan Methods  (PlansCreateMembershipPage)
  // ==========================================

  async clearSearch() {
    await this.membershipSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.membershipSearchInput.clear();
    await this.page.waitForTimeout(500);
  }

  async searchMembership(query) {
    await this.membershipSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.membershipSearchInput.clear();
    await this.membershipSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async filterMembershipByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':      await this.membershipAllStatusFilter.click();      break;
      case 'active':   await this.membershipActiveStatusFilter.click();   break;
      case 'inactive': await this.membershipInactiveStatusFilter.click(); break;
      default: throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async openAddPlan() {
    await this.dismissBannerIfPresent(1000);
    await this.addPlanButton.first().waitFor({ state: 'visible', timeout: 10000 });
    await this.addPlanButton.first().click();
    await this.planDialog.waitFor({ state: 'visible', timeout: 8000 });
  }

  async createMembershipPlan({ name, duration = 30, price = 0, tags = [], isActive = true }) {
    await this.openAddPlan();
    await this.planNameInput.fill(name);
    await this.planDurationInput.fill(String(duration));
    await this.planPriceInput.fill(String(price));
    for (const tag of tags) {
      await this.planTagsInput.fill(tag);
      await this.planTagsInput.press('Enter');
    }
    if (typeof isActive === 'boolean') {
      const isChecked = await this.planIsActiveCheckbox.isChecked();
      if (isChecked !== isActive) await this.planIsActiveCheckbox.setChecked(isActive);
    }
    await this.planSaveButton.click();
    await this.planDialog.waitFor({ state: 'hidden', timeout: 15000 });
    await this.waitForAppReady();
  }

  async editPlan(identifier, updates = {}) {
    const editBtn = this.getEditButtonForRow(identifier).first();
    await editBtn.waitFor({ state: 'visible', timeout: 10000 });
    await editBtn.click();
    await this.planDialog.waitFor({ state: 'visible', timeout: 8000 });
    if (updates.name) {
      await this.planNameInput.clear();
      await this.planNameInput.fill(updates.name);
    }
    if (updates.duration !== undefined) {
      await this.planDurationInput.clear();
      await this.planDurationInput.fill(String(updates.duration));
    }
    if (updates.price !== undefined) {
      await this.planPriceInput.clear();
      await this.planPriceInput.fill(String(updates.price));
    }
    if (Array.isArray(updates.tags)) {
      for (const tag of updates.tags) {
        await this.planTagsInput.fill(tag);
        await this.planTagsInput.press('Enter');
      }
    }
    if (typeof updates.isActive === 'boolean') {
      const isChecked = await this.planIsActiveCheckbox.isChecked();
      if (isChecked !== updates.isActive) await this.planIsActiveCheckbox.setChecked(updates.isActive);
    }
    await this.planSaveButton.click();
    await this.planDialog.waitFor({ state: 'hidden', timeout: 15000 });
    await this.waitForAppReady();
  }

  async deletePlan(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier).first();
    await deleteBtn.waitFor({ state: 'visible', timeout: 10000 });
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 8000 });
    if (confirm) await this.deleteConfirmButton.first().click();
    else         await this.deleteCancelButton.first().click();
    await this.deleteDialog.waitFor({ state: 'hidden', timeout: 10000 });
    await this.waitForAppReady();
  }

  // ==========================================
  // Service / Session Plan Methods  (CreateSessionPlansPage)
  // ==========================================

  async clearSessionSearch() {
    await this.sessionSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.sessionSearchInput.clear();
    await this.page.waitForTimeout(500);
  }

  async searchSession(query) {
    await this.sessionSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.sessionSearchInput.clear();
    await this.sessionSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async filterServiceByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':      await this.serviceAllStatusFilter.click();      break;
      case 'active':   await this.serviceActiveStatusFilter.click();   break;
      case 'inactive': await this.serviceInactiveStatusFilter.click(); break;
      default: throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async openAddService() {
    await this.dismissBannerIfPresent(1000);
    await this.addServiceButton.first().waitFor({ state: 'visible', timeout: 10000 });
    await this.addServiceButton.first().click();
    await this.serviceDialog.waitFor({ state: 'visible', timeout: 8000 });
  }

  /**
   * @param {import('@playwright/test').Locator} combobox
   * @param {string|RegExp} optionPattern
   */
  async selectServiceOption(combobox, optionPattern) {
    await combobox.waitFor({ state: 'visible', timeout: 5000 });
    await combobox.click();
    const pattern = optionPattern instanceof RegExp ? optionPattern : new RegExp(optionPattern, 'i');
    const opt = this.page.getByRole('option', { name: pattern }).first();
    await opt.waitFor({ state: 'visible', timeout: 5000 });
    await opt.click();
  }

  async createServicePlan({
    name,
    price = 1500,
    validityDays = 30,
    numberOfClasses,
    sessionMinutes,
    description,
    mode,
    pricing,
    serviceType,
    category,
    assignment,
    membershipRequirement,
    accessPolicy,
    tags = [],
    isActive,
  }) {
    await this.openAddService();
    if (serviceType) await this.selectServiceOption(this.serviceTypeCombobox, serviceType);
    if (category) await this.selectServiceOption(this.serviceCategoryCombobox, category);
    await this.serviceNameInput.fill(name);
    if (mode && /assignable/i.test(mode)) {
      await this.serviceAssignableButton.click();
    } else if (mode && /redeemable/i.test(mode)) {
      await this.serviceRedeemableButton.click();
    }
    if (numberOfClasses !== undefined) await this.numberOfSessionsInput.fill(String(numberOfClasses));
    await this.validityDaysInput.fill(String(validityDays));
    if (sessionMinutes !== undefined && (await this.sessionMinutesInput.isVisible({ timeout: 500 }).catch(() => false))) {
      await this.sessionMinutesInput.fill(String(sessionMinutes));
    }
    if (pricing && /free/i.test(pricing)) {
      await this.serviceFreeButton.click();
    } else {
      if (pricing && /paid/i.test(pricing)) await this.servicePaidButton.click();
      if (price !== undefined && (await this.servicePriceInput.isVisible({ timeout: 500 }).catch(() => false))) {
        await this.servicePriceInput.fill(String(price));
      }
    }
    if (assignment) await this.selectServiceOption(this.assignmentCombobox, assignment);
    if (membershipRequirement) await this.selectServiceOption(this.membershipRequirementCombobox, membershipRequirement);
    if (accessPolicy) await this.selectServiceOption(this.accessPolicyCombobox, accessPolicy);
    if (description) await this.serviceDescriptionInput.fill(description);
    if (tags.length > 0 && (await this.serviceTagsInput.isVisible({ timeout: 500 }).catch(() => false))) {
      for (const tag of tags) {
        await this.serviceTagsInput.fill(tag);
        await this.serviceTagsInput.press('Enter');
      }
    }
    if (typeof isActive === 'boolean' && (await this.serviceIsActiveCheckbox.isVisible({ timeout: 500 }).catch(() => false))) {
      const isChecked = await this.serviceIsActiveCheckbox.isChecked();
      if (isChecked !== isActive) await this.serviceIsActiveCheckbox.setChecked(isActive);
    }
    await this.serviceSaveButton.click();
    await this.serviceDialog.waitFor({ state: 'hidden', timeout: 15000 });
    await this.waitForAppReady();
  }

  async editServicePlan(identifier, updates = {}) {
    const editBtn = this.getEditButtonForRow(identifier).first();
    await editBtn.waitFor({ state: 'visible', timeout: 10000 });
    await editBtn.click();
    await this.serviceDialog.waitFor({ state: 'visible', timeout: 8000 });
    if (updates.name) {
      await this.serviceNameInput.clear();
      await this.serviceNameInput.fill(updates.name);
    }
    if (updates.numberOfClasses !== undefined) {
      await this.numberOfSessionsInput.clear();
      await this.numberOfSessionsInput.fill(String(updates.numberOfClasses));
    }
    if (updates.validityDays !== undefined) {
      await this.validityDaysInput.clear();
      await this.validityDaysInput.fill(String(updates.validityDays));
    }
    if (updates.sessionMinutes !== undefined && (await this.sessionMinutesInput.isVisible({ timeout: 500 }).catch(() => false))) {
      await this.sessionMinutesInput.clear();
      await this.sessionMinutesInput.fill(String(updates.sessionMinutes));
    }
    if (updates.price !== undefined) {
      await this.servicePriceInput.clear();
      await this.servicePriceInput.fill(String(updates.price));
    }
    if (updates.description !== undefined) {
      await this.serviceDescriptionInput.clear();
      await this.serviceDescriptionInput.fill(updates.description);
    }
    if (typeof updates.isActive === 'boolean' && (await this.serviceIsActiveCheckbox.isVisible({ timeout: 500 }).catch(() => false))) {
      const isChecked = await this.serviceIsActiveCheckbox.isChecked();
      if (isChecked !== updates.isActive) await this.serviceIsActiveCheckbox.setChecked(updates.isActive);
    }
    await this.serviceSaveButton.click();
    await this.serviceDialog.waitFor({ state: 'hidden', timeout: 15000 });
    await this.waitForAppReady();
  }

  async deleteServicePlan(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier).first();
    await deleteBtn.waitFor({ state: 'visible', timeout: 10000 });
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 8000 });
    if (confirm) await this.deleteConfirmButton.first().click();
    else         await this.deleteCancelButton.first().click();
    await this.deleteDialog.waitFor({ state: 'hidden', timeout: 10000 });
    await this.waitForAppReady();
  }

  // ==========================================
  // Facility Plans Delegation  (/facility-plans -> FacilitiesPage)
  // ==========================================

  _getFacilitiesPom() {
    if (!this._facilitiesPom) {
      const { FacilitiesPage } = require('./FacilitiesPage.js');
      this._facilitiesPom = new FacilitiesPage(this.page);
    }
    return this._facilitiesPom;
  }

  get addFacilityPlanButton() { return this._getFacilitiesPom().addFacilityPlanButton; }
  get facilityPlanSearchInput() { return this._getFacilitiesPom().facilityPlanSearchInput; }
  get facilityPlanDialog() { return this._getFacilitiesPom().facilityPlanDialog; }

  async gotoFacilityPlans() { return this._getFacilitiesPom().gotoFacilityPlans(); }
  async clearFacilityPlanSearch() { return this._getFacilitiesPom().clearFacilityPlanSearch(); }
  async searchFacilityPlan(query) { return this._getFacilitiesPom().searchFacilityPlan(query); }
  async openAddFacilityPlan() { return this._getFacilitiesPom().openAddFacilityPlan(); }
  async createFacilityPlan(options) { return this._getFacilitiesPom().createFacilityPlan(options); }
  async editFacilityPlan(identifier, updates) { return this._getFacilitiesPom().editFacilityPlan(identifier, updates); }
  async deleteFacilityPlan(identifier, confirm = true) { return this._getFacilitiesPom().deleteFacilityPlan(identifier, confirm); }
}

// ==========================================
// Zero-break backward-compatible exports
// ==========================================
module.exports = {
  PlansPage,
  PlansCreateMembershipPage: PlansPage,
  PlansMembershipPage:       PlansPage,
  CreateSessionPlansPage:    PlansPage,
  SessionPlansPage:          PlansPage,
  ServicePlansPage:          PlansPage,
};
