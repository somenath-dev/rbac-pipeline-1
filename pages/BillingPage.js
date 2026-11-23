// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Billing, Invoices & Fee Charges.
 * Merges /billing-invoice and /fees capabilities.
 */
class BillingPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.billingUrl = '/billing-invoice';
    this.feesUrl = '/fees';

    // ==========================================
    // 1. Billing & Invoices Elements
    // ==========================================
    this.billingHeading = page.getByRole('heading', { name: /billing & invoices/i })
      .or(page.locator('h1, h2').filter({ hasText: /billing/i }));
    this.activatePlanButton = page.getByRole('button', { name: /activate plan/i });
    this.monthlyTab = page.getByRole('button', { name: /monthly/i }).or(page.getByText('Monthly', { exact: true }));
    this.sixMonthsTab = page.getByRole('button', { name: /6 months/i }).or(page.getByText('6 months', { exact: true }));
    this.yearlyTab = page.getByRole('button', { name: /yearly/i }).or(page.getByText('Yearly', { exact: true }));
    this.invoicesTable = page.locator('table, [role="grid"], .invoice-list');

    // ==========================================
    // 2. Fees & Charges Elements (CreateChargesPage)
    // ==========================================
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

    // DataGrid & table selectors
    this.dataGrid = page.getByRole('grid').or(page.locator('.MuiDataGrid-root, table'));
    this.tableRows = page.locator('.MuiDataGrid-row, tbody tr');
    this.deleteDialog = page.getByRole('dialog').filter({ hasText: /delete/i });
    this.deleteCancelButton = this.deleteDialog.getByRole('button', { name: /cancel/i });
    this.deleteConfirmButton = this.deleteDialog.getByRole('button', { name: /delete|confirm/i });
  }

  async goto() {
    await this.navigate(this.billingUrl);
  }

  async gotoFees() {
    await this.navigate(this.feesUrl);
    await this.feeSearchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  // ==========================================
  // Charges & Fees Action Methods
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
    const editBtn = this.page.locator('.MuiDataGrid-row').filter({ hasText: identifier })
      .locator('button[aria-label="Edit"], button:has-text("Edit")');
    await editBtn.click();
    await this.chargeDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (updates.name) { await this.chargeNameInput.clear(); await this.chargeNameInput.fill(updates.name); }
    if (updates.amount !== undefined) { await this.chargeAmountInput.clear(); await this.chargeAmountInput.fill(String(updates.amount)); }
    if (updates.description !== undefined) { await this.chargeDescriptionInput.clear(); await this.chargeDescriptionInput.fill(updates.description); }
    await this.chargeSaveButton.click();
  }

  async deleteCharge(identifier, confirm = true) {
    const deleteBtn = this.page.locator('.MuiDataGrid-row').filter({ hasText: identifier })
      .locator('button[aria-label="Delete"], button:has-text("Delete")');
    await deleteBtn.click();
    await this.deleteDialog.waitFor({ state: 'visible', timeout: 5000 });
    if (confirm) await this.deleteConfirmButton.click();
    else await this.deleteCancelButton.click();
  }
}

module.exports = {
  BillingPage,
  CreateChargesPage: BillingPage,
  ChargesPage: BillingPage,
  FeesPage: BillingPage,
};
