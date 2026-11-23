// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Unified Facilities Page Object — merges:
 *   - CreateFacilitiesLockersPage  (/facilities)
 *   - CreateFacilityPlanPage       (/facility-plans)
 *   - FacilityBookingsPage         (/sales/facility-bookings)
 *
 * Backward-compat exports alias all original class names.
 */
class FacilitiesPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.lockersUrl  = '/facilities';
    this.plansUrl    = '/facility-plans';
    this.bookingsUrl = '/sales/facility-bookings';
    this.url = this.lockersUrl;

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
    this.showPrevCardsButton = page.getByRole('button', { name: /show previous cards/i })
      .or(page.locator('button[aria-label="Show previous cards"]'));
    this.showNextCardsButton = page.getByRole('button', { name: /show next cards/i })
      .or(page.locator('button[aria-label="Show next cards"]'));

    // ==========================================
    // 2. FACILITIES & LOCKERS controls  (/facilities)
    // ==========================================
    this.addFacilityButton = page.getByRole('button', { name: 'Add facility' })
      .or(page.locator('button[aria-label="Add facility"]'));
    this.facilitySearchInput = page.getByPlaceholder('Search facility...')
      .or(page.getByRole('textbox', { name: /search facility/i }));
    this.facilitySearchScopeTab = page.getByRole('tab', { name: 'Facility', exact: true })
      .or(page.locator('button[aria-label="Facility search"]'));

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
    this.facilityTagsInput = this.facilityDialog.getByPlaceholder('Type and press Enter')
      .or(this.facilityDialog.locator('input[placeholder*="Enter"]'));
    this.notesInput = this.facilityDialog.locator('textarea[name="notes"]');
    this.facilityCancelButton = this.facilityDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.facilitySaveButton = this.facilityDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.facilityDialog.locator('button[type="submit"]'));

    // Column headers for /facilities
    this.colHeaderType = page.getByRole('columnheader', { name: /^type$/i });
    this.colHeaderNumber = page.getByRole('columnheader', { name: /^number$/i });
    this.colHeaderLabel = page.getByRole('columnheader', { name: /^label$/i });
    this.colHeaderBank = page.getByRole('columnheader', { name: /^bank$/i });
    this.colHeaderAvailability = page.getByRole('columnheader', { name: /availability/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /^status$/i });
    this.colHeaderOccupiedBy = page.getByRole('columnheader', { name: /occupied by/i });
    this.colHeaderRate = page.getByRole('columnheader', { name: /^rate$/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // ==========================================
    // 3. FACILITY PLANS controls  (/facility-plans)
    // ==========================================
    this.addFacilityPlanButton = page.getByRole('button', { name: 'Add Facility Plan' })
      .or(page.locator('button[aria-label="Add Facility Plan"]'));
    this.facilityPlanSearchInput = page.getByPlaceholder('Search facility plan...')
      .or(page.getByRole('textbox', { name: /search facility plan/i }));
    this.facilityPlanSearchScopeTab = page.getByRole('tab', { name: 'Facility Plan', exact: true })
      .or(page.locator('button[aria-label="Facility Plan search"]'));

    this.facilityPlanDialog = page.getByRole('dialog')
      .filter({ hasText: /facility plan|create facility plan|edit facility plan/i });
    this.facilityPlanDialogCloseButton = this.facilityPlanDialog.getByRole('button', { name: /close/i })
      .or(this.facilityPlanDialog.locator('button[aria-label="close"]'));
    this.planNameInput = this.facilityPlanDialog.locator('input[name="name"]');
    this.facilityPlanTypeCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /facility type/i }).locator('[role="combobox"]');
    this.priceInput = this.facilityPlanDialog.locator('input[name="price"]');
    this.planDepositAmountInput = this.facilityPlanDialog.locator('input[name="depositAmount"]');
    this.validityDaysInput = this.facilityPlanDialog.locator('input[name="validityDays"]');
    this.deliveryTypeCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /delivery type/i }).locator('[role="combobox"]');
    this.assignmentCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /asset assignment/i }).locator('[role="combobox"]');
    this.membershipRequirementCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /membership required/i }).locator('[role="combobox"]');
    this.accessPolicyCombobox = this.facilityPlanDialog.locator('.MuiFormControl-root').filter({ hasText: /gym access/i }).locator('[role="combobox"]');
    this.facilityPlanTagsInput = this.facilityPlanDialog.getByPlaceholder('Type and press Enter')
      .or(this.facilityPlanDialog.locator('input[placeholder*="Enter"]'));
    this.includeRedeemableUnitsCheckbox = this.facilityPlanDialog.locator('label').filter({ hasText: /include redeemable units/i }).locator('input[type="checkbox"]');
    this.facilityPlanDescriptionInput = this.facilityPlanDialog.locator('textarea[name="description"]');
    this.facilityPlanIsActiveCheckbox = this.facilityPlanDialog.locator('label').filter({ hasText: /active/i }).locator('input[type="checkbox"]');
    this.facilityPlanCancelButton = this.facilityPlanDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.facilityPlanSaveButton = this.facilityPlanDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.facilityPlanDialog.locator('button[type="submit"]'));

    // Column headers for /facility-plans
    this.colHeaderName = page.getByRole('columnheader', { name: /^name$/i });
    this.colHeaderPrice = page.getByRole('columnheader', { name: /^price$/i });
    this.colHeaderPlanType = page.getByRole('columnheader', { name: /^type$/i });
    this.colHeaderValidity = page.getByRole('columnheader', { name: /validity/i });
    this.colHeaderMembership = page.getByRole('columnheader', { name: /membership/i });
    this.colHeaderAccess = page.getByRole('columnheader', { name: /access/i });
    this.colHeaderPlanActive = page.getByRole('columnheader', { name: /active/i });

    // ==========================================
    // 4. FACILITY BOOKINGS controls  (/sales/facility-bookings)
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

    this.bookingSearchInput = page.getByPlaceholder('Search facility booking...')
      .or(page.getByRole('textbox', { name: /search facility booking/i }));
    this.facilityBookingSearchScopeTab = page.getByRole('tab', { name: 'Facility booking', exact: true })
      .or(page.locator('button[aria-label="Facility booking search"]'));

    this.bookingAllStatusTab = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.bookingActiveStatusTab = page.getByRole('radio', { name: /^active\s+\d+/i })
      .or(page.getByRole('radio', { name: /^active$/i }));
    this.bookingUpcomingStatusTab = page.getByRole('radio', { name: /^upcoming/i });
    this.bookingExpiredStatusTab = page.getByRole('radio', { name: /^expired\s+\d+/i })
      .or(page.getByRole('radio', { name: /^expired$/i }));
    this.bookingCancelledStatusTab = page.getByRole('radio', { name: /^cancelled\s+\d+/i })
      .or(page.getByRole('radio', { name: /^cancelled$/i }));

    this.extendViaPosButtons = page.getByRole('menuitem', { name: 'Extend via POS' })
      .or(page.locator('button[aria-label="Extend via POS"]'));
    this.releaseButtons = page.getByRole('menuitem', { name: 'Release' })
      .or(page.locator('button[aria-label="Release"]'));
    this.redeemUnitButtons = page.getByRole('menuitem', { name: 'Redeem unit' })
      .or(page.locator('button[aria-label="Redeem unit"]'));

    this.releaseDialog = page.getByRole('dialog', { name: /release/i });
    this.releaseDialogCancelButton = this.releaseDialog.getByRole('button', { name: /cancel/i });
    this.releaseDialogConfirmButton = this.releaseDialog.getByRole('button', { name: /release|confirm/i });

    this.redeemDialog = page.getByRole('dialog').filter({ hasText: /redeem/i });
    this.redeemDialogCancelButton = this.redeemDialog.getByRole('button', { name: /cancel/i });
    this.redeemDialogConfirmButton = this.redeemDialog.getByRole('button', { name: /redeem|confirm/i });

    // Booking column headers
    this.colHeaderFacility = page.getByRole('columnheader', { name: /facility/i });
    this.colHeaderAssignedLocker = page.getByRole('columnheader', { name: /assigned locker/i });
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderStart = page.getByRole('columnheader', { name: /start/i });
    this.colHeaderEnd = page.getByRole('columnheader', { name: /end/i });
    this.colHeaderRent = page.getByRole('columnheader', { name: /rent/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderAction = page.getByRole('columnheader', { name: /action/i });

    // ==========================================
    // 5. Shared: DataGrid, Delete Dialog, Pagination
    // ==========================================
    this.globalSearchScopeTab = page.getByRole('tab', { name: 'Global', exact: true })
      .or(page.locator('button[aria-label="Global search"]'));
    this.dataGrid = page.getByRole('grid');
    this.tableRows = this.dataGrid.getByRole('row');
    this.dataRows = this.dataGrid.locator('.MuiDataGrid-row');
    this.tableCells = this.dataGrid.getByRole('gridcell');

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

    // Aliases for backward-compat
    this.saveButton = this.facilitySaveButton;
    this.cancelButton = this.facilityCancelButton;
    this.tagsInput = this.facilityTagsInput;
  }

  // ==========================================
  // Dynamic Row Getters
  // ==========================================

  /** @param {string} identifier */
  getRow(identifier) {
    return this.dataGrid.locator('.MuiDataGrid-row')
      .filter({ hasText: new RegExp(identifier, 'i') }).first();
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

  /** @param {string} identifier */
  getExtendViaPosButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Extend via POS' })
      .or(this.getRow(identifier).locator('button[aria-label="Extend via POS"]'));
  }

  /** @param {string} identifier */
  getReleaseButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Release' })
      .or(this.getRow(identifier).locator('button[aria-label="Release"]'));
  }

  /** @param {string} identifier */
  getRedeemUnitButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Redeem unit' })
      .or(this.getRow(identifier).locator('button[aria-label="Redeem unit"]'));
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
    await this.navigate(this.lockersUrl);
    await this.facilitySearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  async gotoLockers() { return this.goto(); }

  async gotoFacilityPlans() {
    await this.navigate(this.plansUrl);
    await this.facilityPlanSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  async gotoFacilityBookings() {
    await this.navigate(this.bookingsUrl);
    await this.bookingSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * @param {'membership'|'service'|'facility'|'fees'|'charges'|'lockers'} view
   */
  async switchToCardView(view) {
    switch (view.toLowerCase()) {
      case 'membership': await this.membershipPlansCard.click();     break;
      case 'service':    await this.serviceSessionPlansCard.click(); break;
      case 'facility':   await this.facilityPlansCard.click();       break;
      case 'fees':
      case 'charges':    await this.revenueFeesCard.click();         break;
      case 'lockers':    await this.lockerInventoryCard.click();     break;
      default: throw new Error(`Unknown card view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  // ==========================================
  // Facilities & Lockers Methods  (CreateFacilitiesLockersPage)
  // ==========================================

  async searchFacility(query) {
    await this.facilitySearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.facilitySearchInput.clear();
    await this.facilitySearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async openAddFacility() {
    await this.addFacilityButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addFacilityButton.click();
    await this.facilityDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  async createFacility({ name, capacity, monthlyRate, dailyRate, depositAmount, notes, tags = [] }) {
    await this.openAddFacility();
    await this.facilityNameInput.fill(name);
    await this.capacityInput.fill(String(capacity));
    if (monthlyRate !== undefined)   await this.monthlyRateInput.fill(String(monthlyRate));
    if (dailyRate !== undefined)     await this.dailyRateInput.fill(String(dailyRate));
    if (depositAmount !== undefined) await this.depositAmountInput.fill(String(depositAmount));
    if (notes) await this.notesInput.fill(notes);
    for (const tag of tags) {
      await this.facilityTagsInput.fill(tag);
      await this.facilityTagsInput.press('Enter');
    }
    await this.facilitySaveButton.click();
  }

  async editFacility(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.facilityDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (updates.name)         { await this.facilityNameInput.clear(); await this.facilityNameInput.fill(updates.name); }
    if (updates.capacity !== undefined) { await this.capacityInput.clear(); await this.capacityInput.fill(String(updates.capacity)); }
    if (updates.monthlyRate !== undefined) { await this.monthlyRateInput.clear(); await this.monthlyRateInput.fill(String(updates.monthlyRate)); }
    if (updates.notes !== undefined) { await this.notesInput.clear(); await this.notesInput.fill(updates.notes); }
    await this.facilitySaveButton.click();
  }

  async deleteFacility(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier);
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (confirm) await this.deleteConfirmButton.click();
    else         await this.deleteCancelButton.click();
  }

  // ==========================================
  // Facility Plans Methods  (CreateFacilityPlanPage)
  // ==========================================

  async searchFacilityPlan(query) {
    await this.facilityPlanSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.facilityPlanSearchInput.clear();
    await this.facilityPlanSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async openAddFacilityPlan() {
    await this.addFacilityPlanButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addFacilityPlanButton.click();
    await this.facilityPlanDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  async createFacilityPlan({ name, price, validityDays, depositAmount, description, tags = [], isActive = true }) {
    await this.openAddFacilityPlan();
    await this.planNameInput.fill(name);
    await this.priceInput.fill(String(price));
    await this.validityDaysInput.fill(String(validityDays));
    if (depositAmount !== undefined) await this.planDepositAmountInput.fill(String(depositAmount));
    if (description) await this.facilityPlanDescriptionInput.fill(description);
    for (const tag of tags) {
      await this.facilityPlanTagsInput.fill(tag);
      await this.facilityPlanTagsInput.press('Enter');
    }
    if (typeof isActive === 'boolean') {
      const isChecked = await this.facilityPlanIsActiveCheckbox.isChecked();
      if (isChecked !== isActive) await this.facilityPlanIsActiveCheckbox.setChecked(isActive);
    }
    await this.facilityPlanSaveButton.click();
  }

  async editFacilityPlan(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.facilityPlanDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (updates.name) { await this.planNameInput.clear(); await this.planNameInput.fill(updates.name); }
    if (updates.price !== undefined) { await this.priceInput.clear(); await this.priceInput.fill(String(updates.price)); }
    if (updates.depositAmount !== undefined) { await this.planDepositAmountInput.clear(); await this.planDepositAmountInput.fill(String(updates.depositAmount)); }
    if (updates.validityDays !== undefined) { await this.validityDaysInput.clear(); await this.validityDaysInput.fill(String(updates.validityDays)); }
    if (typeof updates.isActive === 'boolean') {
      const isChecked = await this.facilityPlanIsActiveCheckbox.isChecked();
      if (isChecked !== updates.isActive) await this.facilityPlanIsActiveCheckbox.setChecked(updates.isActive);
    }
    await this.facilityPlanSaveButton.click();
  }

  async deleteFacilityPlan(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier);
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (confirm) await this.deleteConfirmButton.click();
    else         await this.deleteCancelButton.click();
  }

  // ==========================================
  // Facility Bookings Methods  (FacilityBookingsPage)
  // ==========================================

  async searchBooking(query) {
    await this.bookingSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.bookingSearchInput.clear();
    await this.bookingSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * @param {'all'|'active'|'upcoming'|'expired'|'cancelled'} status
   */
  async filterBookingByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':       await this.bookingAllStatusTab.click();       break;
      case 'active':    await this.bookingActiveStatusTab.click();    break;
      case 'upcoming':  await this.bookingUpcomingStatusTab.click();  break;
      case 'expired':   await this.bookingExpiredStatusTab.click();   break;
      case 'cancelled': await this.bookingCancelledStatusTab.click(); break;
      default: throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async extendViaPos(identifier) {
    const btn = this.getExtendViaPosButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async releaseBooking(identifier, confirm = true) {
    const btn = this.getReleaseButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.releaseDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (confirm) await this.releaseDialogConfirmButton.click();
    else         await this.releaseDialogCancelButton.click();
  }

  async redeemUnit(identifier, confirm = true) {
    const btn = this.getRedeemUnitButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    if (await this.redeemDialog.isVisible({ timeout: 3000 }).catch(() => false)) {
      if (confirm) await this.redeemDialogConfirmButton.click();
      else         await this.redeemDialogCancelButton.click();
    }
  }

  async switchSalesView(view) {
    switch (view.toLowerCase()) {
      case 'orders':      await this.ordersViewButton.click();         break;
      case 'memberships': await this.membershipsViewButton.click();    break;
      case 'services':    await this.servicesViewButton.click();       break;
      case 'facilities':  await this.facilityBookingsViewButton.click(); break;
      default: throw new Error(`Unknown view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }
}

// ==========================================
// Zero-break backward-compatible exports
// ==========================================
module.exports = {
  FacilitiesPage,
  CreateFacilitiesLockersPage: FacilitiesPage,
  FacilitiesLockersPage:       FacilitiesPage,
  CreateFacilityPlanPage:      FacilitiesPage,
  FacilityPlansPage:           FacilitiesPage,
  FacilityBookingsPage:        FacilitiesPage,
};
