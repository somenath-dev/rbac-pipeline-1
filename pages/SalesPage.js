// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Unified Sales Page Object — merges:
 *   - SellMembershipsPage  (/sales/memberships)
 *   - ServicePage          (/sales/services)
 *   - CreateChargesPage    (/fees)
 *
 * Backward-compat exports alias all original class names.
 */
class SalesPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.membershipsUrl = '/sales/memberships';
    this.servicesUrl    = '/sales/services';
    this.feesUrl        = '/fees';
    this.url = this.membershipsUrl;

    // ==========================================
    // 1. Sales Navigation Cards (view switcher)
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
    // 2. MEMBERSHIPS tab controls  (SellMembershipsPage)
    // ==========================================
    this.subscriptionSettingsButton = page.getByRole('button', { name: 'Subscription settings' })
      .or(page.locator('button[aria-label="Subscription settings"]'));
    this.membershipSearchInput = page.getByPlaceholder('Search subscription...')
      .or(page.getByRole('textbox', { name: /search subscription/i }));
    this.subscriptionSearchScopeTab = page.getByRole('tab', { name: 'Subscription', exact: true })
      .or(page.locator('button[aria-label="Subscription search"]'));

    this.allMembershipStatusTab = page.getByRole('radio', { name: /^all\s+\d+/i })
      .or(page.getByRole('radio', { name: /^all$/i }));
    this.activeMembershipStatusTab = page.getByRole('radio', { name: /^active\s+\d+/i })
      .or(page.getByRole('radio', { name: /^active$/i }));
    this.upcomingMembershipStatusTab = page.getByRole('radio', { name: /^upcoming/i });
    this.expiredMembershipStatusTab = page.getByRole('radio', { name: /^expired\s+\d+/i })
      .or(page.getByRole('radio', { name: /^expired$/i }));
    this.cancelledMembershipStatusTab = page.getByRole('radio', { name: /^cancelled\s+\d+/i })
      .or(page.getByRole('radio', { name: /^cancelled$/i }));

    this.viewOrderButtons = page.getByRole('menuitem', { name: 'View order' })
      .or(page.locator('button[aria-label="View order"]'));
    this.editSubscriptionButtons = page.getByRole('menuitem', { name: 'Edit subscription' })
      .or(page.locator('button[aria-label="Edit subscription"]'));
    this.membershipMoreActionButtons = page.getByRole('menuitem', { name: 'more' })
      .or(page.locator('button[aria-label="more"]'));
    this.actionMenu = page.locator('[role="menu"], .MuiMenu-root');
    this.menuItemViewDetails = page.getByRole('menuitem', { name: 'View details' });

    // Membership column headers
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderCode = page.getByRole('columnheader', { name: /code/i });
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderStartDate = page.getByRole('columnheader', { name: /start date/i });
    this.colHeaderEndDate = page.getByRole('columnheader', { name: /end date/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderPayment = page.getByRole('columnheader', { name: /payment/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // ==========================================
    // 3. SERVICES tab controls  (ServicePage)
    // ==========================================
    this.scanSessionQRButton = page.getByRole('button', { name: 'Scan session QR' })
      .or(page.locator('button[aria-label="Scan session QR"]'));
    this.serviceSearchInput = page.getByPlaceholder('Search member session...')
      .or(page.getByRole('textbox', { name: /search member session/i }));
    this.sessionSearchScopeButton = page.getByRole('button', { name: 'Member Session search' })
      .or(page.getByRole('tab', { name: /member session/i }));
    this.globalSearchScopeButton = page.getByRole('button', { name: 'Global search' })
      .or(page.getByRole('tab', { name: /global/i }));
    this.serviceTypeSelect = page.locator('.MuiSelect-select, [role="combobox"]').first();

    this.allServiceStatusTab = page.getByRole('button', { name: /^all\s+\d+/i })
      .or(page.getByRole('button', { name: /^all$/i }));
    this.activeServiceStatusTab = page.getByRole('button', { name: /^active\s+\d+/i })
      .or(page.getByRole('button', { name: /^active$/i }));
    this.upcomingServiceStatusTab = page.getByRole('button', { name: /^upcoming/i });
    this.expiredServiceStatusTab = page.getByRole('button', { name: /^expired\s+\d+/i })
      .or(page.getByRole('button', { name: /^expired$/i }));

    this.editSessionPackButtons = page.getByRole('button', { name: 'Edit session pack' })
      .or(page.locator('button[aria-label="Edit session pack"]'));
    this.viewSessionPackButtons = page.getByRole('button', { name: 'View session pack' })
      .or(page.locator('button[aria-label="View session pack"]'));
    this.viewPassButtons = page.getByRole('button', { name: 'View pass' })
      .or(page.locator('button[aria-label="View pass"]'));
    this.redeemButtons = page.getByRole('button', { name: 'Redeem', exact: true })
      .or(page.locator('button:has-text("Redeem")'));

    this.editModal = page.getByRole('dialog').filter({ hasText: /edit session pack/i });
    this.editModalStartDateButton = this.editModal.getByRole('button', { name: /choose date/i });
    this.editModalTrainerCombobox = this.editModal.getByRole('combobox', { name: /trainer/i });
    this.editModalCancelButton = this.editModal.getByRole('button', { name: 'Cancel', exact: true });
    this.editModalSaveButton = this.editModal.getByRole('button', { name: 'Save', exact: true });

    this.colHeaderTrainer = page.getByRole('columnheader', { name: /trainer/i });
    this.colHeaderRedeemed = page.getByRole('columnheader', { name: /redeemed/i });
    this.colHeaderExpiry = page.getByRole('columnheader', { name: /expiry/i });
    this.colHeaderValidUntil = page.getByRole('columnheader', { name: /valid until/i });

    // ==========================================
    // 4. FEES / CHARGES controls  (CreateChargesPage)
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

    this.addFeeButton = page.getByRole('button', { name: 'Add Fee' })
      .or(page.locator('button[aria-label="Add Fee"]'));
    this.addChargeButton = this.addFeeButton;
    this.feeSearchInput = page.getByPlaceholder('Search fee...')
      .or(page.getByRole('textbox', { name: /search fee/i }));
    this.feeSearchScopeTab = page.getByRole('tab', { name: 'Fee', exact: true })
      .or(page.locator('button[aria-label="Fee search"]'));

    this.chargeDialog = page.getByRole('dialog')
      .filter({ hasText: /fee|charge|create fee|edit fee/i });
    this.chargeDialogCloseButton = this.chargeDialog.getByRole('button', { name: /close/i })
      .or(this.chargeDialog.locator('button[aria-label="close"]'));
    this.chargeNameInput = this.chargeDialog.locator('input[name="name"]');
    this.chargeDescriptionInput = this.chargeDialog.locator('textarea[name="description"]');
    this.chargeAmountInput = this.chargeDialog.locator('input[name="amount"]');
    this.chargeTagsInput = this.chargeDialog.getByPlaceholder('Type and press Enter')
      .or(this.chargeDialog.locator('input[placeholder*="Enter"]'));
    this.chargeCancelButton = this.chargeDialog.getByRole('button', { name: 'Cancel', exact: true });
    this.chargeSaveButton = this.chargeDialog.getByRole('button', { name: 'Save', exact: true })
      .or(this.chargeDialog.locator('button[type="submit"]'));

    this.colHeaderCharge = page.getByRole('columnheader', { name: /charge/i });
    this.colHeaderAmount = page.getByRole('columnheader', { name: /amount/i });

    // ==========================================
    // 5. Shared: DataGrid, Global Search, Delete Dialog, Pagination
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

    // General search input (auto-detects whichever is visible)
    this.searchInput = this.membershipSearchInput;

    // ==========================================
    // 6. Member POS ("New Sale - <Member>") Modal Controls
    // ==========================================
    this.newSaleDialog = page.getByRole('dialog')
      .filter({ hasText: /new sale|order summary/i }).first();
    this.posPackagesTab = this.newSaleDialog.getByRole('tab', { name: /^packages$/i })
      .or(this.newSaleDialog.getByRole('button', { name: /^packages$/i }));
    this.posMembershipsTab = this.newSaleDialog.getByRole('tab', { name: /^memberships$/i })
      .or(this.newSaleDialog.getByRole('button', { name: /^memberships$/i }));
    this.posServicesTab = this.newSaleDialog.getByRole('tab', { name: /^services$/i })
      .or(this.newSaleDialog.getByRole('button', { name: /^services$/i }));
    this.posFacilitiesTab = this.newSaleDialog.getByRole('tab', { name: /^facilities$/i })
      .or(this.newSaleDialog.getByRole('button', { name: /^facilities$/i }));
    this.posProductsTab = this.newSaleDialog.getByRole('tab', { name: /^products$/i })
      .or(this.newSaleDialog.getByRole('button', { name: /^products$/i }));
    this.posChargesTab = this.newSaleDialog.getByRole('tab', { name: /^charges$/i })
      .or(this.newSaleDialog.getByRole('button', { name: /^charges$/i }));

    this.posPlanCards = this.newSaleDialog.locator('button')
      .filter({ hasText: /days/i })
      .filter({ hasText: /₹/ });
    this.posServiceCards = this.newSaleDialog.locator('button:not([role="tab"])')
      .filter({ hasText: /sessions|days|validity/i })
      .filter({ hasText: /₹/ })
      .filter({ hasNotText: /15,00,00,00/ });
    this.posServiceStaffDropdown = this.newSaleDialog.locator('.MuiFormControl-root')
      .filter({ hasText: /staff/i })
      .locator('[role="combobox"]').first();
    this.posServiceStaffOptions = page.locator('[role="option"]:not([aria-disabled="true"]):not(.Mui-disabled)')
      .filter({ hasNotText: /^none$|^unassigned$|^select/i });
    this.posStartDateAutoRadio = this.newSaleDialog.locator('input[type="radio"][value="auto"]');
    this.posStartDateCustomRadio = this.newSaleDialog.locator('input[type="radio"][value="custom"]');
    this.posAddSubscriptionToCartButton = this.newSaleDialog.getByRole('button', { name: /add subscription to cart/i });
    this.posAddServiceToCartButton = this.newSaleDialog.getByRole('button', { name: /add service to cart/i });

    this.posPaymentFullButton = this.newSaleDialog.getByRole('button', { name: /^full paid$/i });
    this.posPaymentPartialButton = this.newSaleDialog.getByRole('button', { name: /^partial$/i });
    this.posPaymentUnpaidButton = this.newSaleDialog.getByRole('button', { name: /^unpaid$/i });
    this.posNotesInput = this.newSaleDialog.locator('textarea').first();
    this.posCompleteSaleButton = this.newSaleDialog.getByRole('button', { name: /complete sale/i });

    this.saleCompletedDialog = page.getByRole('dialog')
      .filter({ hasText: /sale completed|order completed|invoice no/i }).first();
    this.saleCompletedDoneButton = this.saleCompletedDialog.getByRole('button', { name: /^done$/i });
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
  getViewOrderButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'View order' })
      .or(this.getRow(identifier).locator('button[aria-label="View order"]'));
  }

  /** @param {string} identifier */
  getEditSubscriptionButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'Edit subscription' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit subscription"]'));
  }

  /** @param {string} identifier */
  getMoreButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('menuitem', { name: 'more' })
      .or(this.getRow(identifier).locator('button[aria-label="more"]'));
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
  getEditSessionPackButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'Edit session pack' })
      .or(this.getRow(identifier).locator('button[aria-label="Edit session pack"]'));
  }

  /** @param {string} identifier */
  getViewSessionPackButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: /view session pack|view pass/i })
      .or(this.getRow(identifier).locator('button[aria-label*="view" i]'));
  }

  /** @param {string} identifier */
  getRedeemButtonForRow(identifier) {
    return this.getRow(identifier).getByRole('button', { name: 'Redeem', exact: true })
      .or(this.getRow(identifier).locator('button:has-text("Redeem")'));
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
    await this.navigate(this.membershipsUrl);
    await this.membershipSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  async gotoMemberships() { return this.goto(); }

  async gotoServices() {
    await this.navigate(this.servicesUrl);
    await this.serviceSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  async gotoFees() {
    await this.navigate(this.feesUrl);
    await this.feeSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * @param {'orders'|'memberships'|'services'|'facilities'} view
   */
  async switchView(view) {
    switch (view.toLowerCase()) {
      case 'orders':      await this.ordersViewButton.click();           break;
      case 'memberships': await this.membershipsViewButton.click();      break;
      case 'services':    await this.servicesViewButton.click();         break;
      case 'facilities':  await this.facilityBookingsViewButton.click(); break;
      default: throw new Error(`Unknown view: "${view}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  // ==========================================
  // Membership Methods  (SellMembershipsPage)
  // ==========================================

  async searchMembership(query) {
    await this.membershipSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.membershipSearchInput.clear();
    await this.membershipSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async filterMembershipByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':       await this.allMembershipStatusTab.click();       break;
      case 'active':    await this.activeMembershipStatusTab.click();    break;
      case 'upcoming':  await this.upcomingMembershipStatusTab.click();  break;
      case 'expired':   await this.expiredMembershipStatusTab.click();   break;
      case 'cancelled': await this.cancelledMembershipStatusTab.click(); break;
      default: throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async viewOrder(identifier) {
    const btn = this.getViewOrderButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async editSubscription(identifier) {
    const btn = this.getEditSubscriptionButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
  }

  async openMoreMenu(identifier) {
    const btn = this.getMoreButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.actionMenu.waitFor({ state: 'visible', timeout: 5000 });
  }

  async viewDetails(identifier) {
    await this.openMoreMenu(identifier);
    await this.menuItemViewDetails.waitFor({ state: 'visible', timeout: 5000 });
    await this.menuItemViewDetails.click();
  }

  async openSubscriptionSettings() {
    await this.subscriptionSettingsButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.subscriptionSettingsButton.click();
  }

  // ==========================================
  // Service / Session Methods  (ServicePage)
  // ==========================================

  async searchService(query) {
    await this.serviceSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.serviceSearchInput.clear();
    await this.serviceSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async filterServiceByStatus(status) {
    switch (status.toLowerCase()) {
      case 'all':      await this.allServiceStatusTab.click();      break;
      case 'active':   await this.activeServiceStatusTab.click();   break;
      case 'upcoming': await this.upcomingServiceStatusTab.click(); break;
      case 'expired':  await this.expiredServiceStatusTab.click();  break;
      default: throw new Error(`Unknown status filter: "${status}"`);
    }
    await this.page.waitForTimeout(1000);
  }

  async openScanSessionQR() {
    await this.scanSessionQRButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.scanSessionQRButton.click();
  }

  async clickRowEdit(identifier) {
    const btn = this.getEditSessionPackButtonForRow(identifier);
    await btn.waitFor({ state: 'visible', timeout: 10000 });
    await btn.click();
    await this.editModal.waitFor({ state: 'visible', timeout: 10000 });
  }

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

  // ==========================================
  // Charges / Fees Methods  (CreateChargesPage)
  // ==========================================

  async searchFees(query) {
    await this.feeSearchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.feeSearchInput.clear();
    await this.feeSearchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  async openAddFee() {
    await this.addFeeButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addFeeButton.click();
    await this.chargeDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  async createCharge({ name, amount, description, tags = [] }) {
    await this.openAddFee();
    await this.chargeNameInput.fill(name);
    await this.chargeAmountInput.fill(String(amount));
    if (description) await this.chargeDescriptionInput.fill(description);
    for (const tag of tags) {
      await this.chargeTagsInput.fill(tag);
      await this.chargeTagsInput.press('Enter');
    }
    await this.chargeSaveButton.click();
  }

  async editCharge(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.chargeDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (updates.name) { await this.chargeNameInput.clear(); await this.chargeNameInput.fill(updates.name); }
    if (updates.amount !== undefined) { await this.chargeAmountInput.clear(); await this.chargeAmountInput.fill(String(updates.amount)); }
    if (updates.description !== undefined) { await this.chargeDescriptionInput.clear(); await this.chargeDescriptionInput.fill(updates.description); }
    await this.chargeSaveButton.click();
  }

  async deleteCharge(identifier, confirm = true) {
    const deleteBtn = this.getDeleteButtonForRow(identifier);
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (confirm) await this.deleteConfirmButton.click();
    else         await this.deleteCancelButton.click();
  }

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
  // Member POS Checkout Methods ("New Sale - <Member>")
  // ==========================================

  /**
   * Returns a payment method toggle button inside the New Sale POS dialog.
   * @param {'UPI' | 'Cash' | 'Card' | 'Bank Transfer'} method
   */
  getPosPaymentMethodButton(method) {
    return this.newSaleDialog.getByRole('button', { name: new RegExp(`^${method}$`, 'i') });
  }

  /**
   * Selects the Memberships tab inside an open New Sale POS dialog, adds a membership plan
   * to the cart, sets payment details, completes the sale, and optionally closes the receipt modal.
   *
   * @param {{
   *   planName?: string,
   *   startDateMode?: 'auto' | 'custom',
   *   paymentStatus?: 'Full paid' | 'Partial' | 'Unpaid',
   *   paymentMethod?: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer',
   *   notes?: string,
   *   finishAfterReceipt?: boolean,
   * }} [options]
   */
  async sellMembershipInPos({
    planName,
    startDateMode = 'auto',
    paymentStatus = 'Full paid',
    paymentMethod = 'Cash',
    notes,
    finishAfterReceipt = true,
  } = {}) {
    await expect(this.newSaleDialog).toBeVisible({ timeout: 10000 });

    const membershipsTab = this.posMembershipsTab.first();
    await expect(membershipsTab).toBeVisible({ timeout: 8000 });
    await membershipsTab.click();

    await expect(this.posPlanCards.first()).toBeVisible({ timeout: 10000 });
    const planCard = planName
      ? this.posPlanCards.filter({ hasText: new RegExp(String(planName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).first()
      : this.posPlanCards.first();
    await expect(planCard).toBeVisible({ timeout: 10000 });

    const selectedCardText = ((await planCard.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ');
    const resolvedPlanName = selectedCardText
      .replace(/^\d+\s*days\s*/i, '')
      .replace(/\s*₹[\d,.]+.*$/s, '')
      .trim() || selectedCardText;

    await planCard.click();

    if (startDateMode === 'auto' && (await this.posStartDateAutoRadio.isVisible({ timeout: 1500 }).catch(() => false))) {
      if (!(await this.posStartDateAutoRadio.isChecked().catch(() => false))) {
        await this.posStartDateAutoRadio.check().catch(() => {});
      }
    }

    const addCartBtn = this.posAddSubscriptionToCartButton.first();
    await expect(addCartBtn).toBeVisible({ timeout: 8000 });
    await addCartBtn.click();

    const receiptText = await this._completePosCheckout({
      expectedPlanName: resolvedPlanName,
      paymentStatus,
      paymentMethod,
      notes,
      finishAfterReceipt,
    });

    return {
      selectedCardText,
      planName: resolvedPlanName,
      receiptText,
    };
  }

  /**
   * Completes the shared POS Order Summary -> Payment -> Receipt checkout inside New Sale.
   * @param {{
   *   expectedPlanName?: string,
   *   paymentStatus?: 'Full paid' | 'Partial' | 'Unpaid',
   *   paymentMethod?: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer',
   *   notes?: string,
   *   finishAfterReceipt?: boolean,
   * }} options
   */
  async _completePosCheckout({
    expectedPlanName,
    paymentStatus = 'Full paid',
    paymentMethod = 'Cash',
    notes,
    finishAfterReceipt = true,
  } = {}) {
    await expect(this.newSaleDialog).toContainText(/order summary/i, { timeout: 8000 });
    await expect(this.newSaleDialog).toContainText(/1\s*item/i, { timeout: 8000 });
    if (expectedPlanName) {
      await expect(this.newSaleDialog).toContainText(expectedPlanName, { timeout: 8000 });
    }

    if (paymentStatus && /unpaid/i.test(paymentStatus)) {
      if (await this.posPaymentUnpaidButton.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.posPaymentUnpaidButton.first().click();
      }
    } else if (paymentStatus && /partial/i.test(paymentStatus)) {
      if (await this.posPaymentPartialButton.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.posPaymentPartialButton.first().click();
      }
    } else if (await this.posPaymentFullButton.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await this.posPaymentFullButton.first().click();
    }

    if (paymentMethod && !/unpaid/i.test(paymentStatus)) {
      const methodBtn = this.getPosPaymentMethodButton(paymentMethod).first();
      if (await methodBtn.isVisible({ timeout: 3000 }).catch(() => false)) {
        await methodBtn.click();
      }
    }

    if (notes && (await this.posNotesInput.isVisible({ timeout: 1000 }).catch(() => false))) {
      await this.posNotesInput.fill(notes);
    }

    const completeBtn = this.posCompleteSaleButton.first();
    await expect(completeBtn).toBeEnabled({ timeout: 8000 });
    await completeBtn.click();

    await expect(this.saleCompletedDialog).toBeVisible({ timeout: 25000 });
    const receiptText = ((await this.saleCompletedDialog.innerText().catch(() => '')) || '').trim().replace(/\s+/g, ' ');

    if (finishAfterReceipt) {
      const doneBtn = this.saleCompletedDoneButton.first();
      await expect(doneBtn).toBeVisible({ timeout: 5000 });
      await doneBtn.click();
      await expect(this.saleCompletedDialog).toBeHidden({ timeout: 10000 });
      await this.waitForAppReady();
    }

    return receiptText;
  }

  /**
   * Selects the Services tab inside an open New Sale POS dialog, picks a service plan,
   * assigns an enabled staff member if the Staff selector is shown, adds it to cart,
   * and completes the payment & receipt flow.
   *
   * @param {{
   *   planName?: string,
   *   planIndex?: number,
   *   staffName?: string,
   *   startDateMode?: 'auto' | 'custom',
   *   paymentStatus?: 'Full paid' | 'Partial' | 'Unpaid',
   *   paymentMethod?: 'UPI' | 'Cash' | 'Card' | 'Bank Transfer',
   *   notes?: string,
   *   finishAfterReceipt?: boolean,
   * }} [options]
   */
  async sellServiceInPos({
    planName,
    planIndex = 0,
    staffName,
    startDateMode = 'auto',
    paymentStatus = 'Full paid',
    paymentMethod = 'Cash',
    notes,
    finishAfterReceipt = true,
  } = {}) {
    await expect(this.newSaleDialog).toBeVisible({ timeout: 10000 });

    const servicesTab = this.posServicesTab.first();
    await expect(servicesTab).toBeVisible({ timeout: 8000 });
    await servicesTab.click();

    await expect(this.posServiceCards.first()).toBeVisible({ timeout: 10000 });
    let serviceCard;
    if (planName) {
      serviceCard = this.posServiceCards
        .filter({ hasText: new RegExp(String(planName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') })
        .first();
    } else {
      const count = await this.posServiceCards.count();
      const safeIdx = count > 0 ? planIndex % count : 0;
      serviceCard = this.posServiceCards.nth(safeIdx);
    }
    await expect(serviceCard).toBeVisible({ timeout: 10000 });

    const rawCardText = (await serviceCard.innerText().catch(() => '')) || '';
    const rawLines = rawCardText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
    const subtitleIdx = rawLines.findIndex((line) => line.includes('·'));
    const priceIdx = rawLines.findIndex((line) => line.startsWith('₹'));
    let resolvedPlanName = '';
    if (subtitleIdx > 0) {
      resolvedPlanName = rawLines[subtitleIdx - 1];
    } else if (priceIdx > 1) {
      resolvedPlanName = rawLines[priceIdx - 1];
    } else if (rawLines.length > 0) {
      resolvedPlanName = rawLines[rawLines.length - 1];
    }
    const selectedCardText = rawCardText.trim().replace(/\s+/g, ' ');

    await serviceCard.click();

    let assignedStaffName = '';
    if (await this.posServiceStaffDropdown.isVisible({ timeout: 2500 }).catch(() => false)) {
      await this.posServiceStaffDropdown.click();
      const targetStaffOption = staffName
        ? this.posServiceStaffOptions.filter({ hasText: new RegExp(String(staffName).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i') }).first()
        : this.posServiceStaffOptions.first();
      if (await targetStaffOption.isVisible({ timeout: 3000 }).catch(() => false)) {
        assignedStaffName = ((await targetStaffOption.innerText().catch(() => '')) || '').trim();
        await targetStaffOption.click();
      } else {
        await this.page.keyboard.press('Escape').catch(() => {});
      }
    }

    if (startDateMode === 'auto' && (await this.posStartDateAutoRadio.isVisible({ timeout: 1500 }).catch(() => false))) {
      if (!(await this.posStartDateAutoRadio.isChecked().catch(() => false))) {
        await this.posStartDateAutoRadio.check().catch(() => {});
      }
    }

    const addServiceBtn = this.posAddServiceToCartButton.first();
    await expect(addServiceBtn).toBeVisible({ timeout: 8000 });
    await expect(addServiceBtn).toBeEnabled({ timeout: 8000 });
    await addServiceBtn.click();

    const receiptText = await this._completePosCheckout({
      expectedPlanName: resolvedPlanName,
      paymentStatus,
      paymentMethod,
      notes,
      finishAfterReceipt,
    });

    return {
      selectedCardText,
      planName: resolvedPlanName,
      assignedStaffName,
      receiptText,
    };
  }
}

// ==========================================
// Zero-break backward-compatible exports
// ==========================================
module.exports = {
  SalesPage,
  SellMembershipsPage:  SalesPage,
  ServicePage:          SalesPage,
  ServicesPage:         SalesPage,
  CreateChargesPage:    SalesPage,
  FeesPage:             SalesPage,
  ChargesPage:          SalesPage,
};
