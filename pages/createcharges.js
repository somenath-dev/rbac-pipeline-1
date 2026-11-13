// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Plans & Setup - Charges / Fees page (/fees).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class CreateChargesPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/fees';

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
    this.addFeeButton = page.getByRole('button', { name: 'Add Fee' })
      .or(page.locator('button[aria-label="Add Fee"]'));
    this.addChargeButton = this.addFeeButton;

    // ==========================================
    // 3. Search & Search Scope Controls
    // Priority: getByRole > getByPlaceholder
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search fee...')
      .or(page.getByRole('textbox', { name: /search fee/i }));
    this.feeSearchScopeTab = page.getByRole('tab', { name: 'Fee', exact: true })
      .or(page.locator('button[aria-label="Fee search"]'));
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
    this.colHeaderCharge = page.getByRole('columnheader', { name: /charge/i });
    this.colHeaderAmount = page.getByRole('columnheader', { name: /amount/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Table Row Action Buttons (Collections)
    this.editButtons = page.getByRole('menuitem', { name: 'Edit' })
      .or(page.locator('button[aria-label="Edit"]'));
    this.deleteButtons = page.getByRole('menuitem', { name: 'Delete' })
      .or(page.locator('button[aria-label="Delete"]'));

    // ==========================================
    // 5. Create / Edit Fee / Charge Modal Dialog & Form Fields
    // ==========================================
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
   * Get table row locator filtered by charge/fee name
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
   * Navigate to the Fees / Charges page
   */
  async goto() {
    await this.navigate(this.url);
    await this.searchInput.waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Search fees/charges by query
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.searchInput.fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Open the Add Fee dialog
   */
  async openAddFee() {
    await this.addFeeButton.waitFor({ state: 'visible', timeout: 10000 });
    await this.addFeeButton.click();
    await this.chargeDialog.waitFor({ state: 'visible', timeout: 5000 });
  }

  /**
   * Fill and save a new charge/fee
   * @param {{
   *   name: string,
   *   amount: number|string,
   *   description?: string,
   *   tags?: string[]
   * }} chargeData
   */
  async createCharge({ name, amount, description, tags = [] }) {
    await this.openAddFee();
    await this.chargeNameInput.fill(name);
    await this.chargeAmountInput.fill(String(amount));

    if (description) {
      await this.chargeDescriptionInput.fill(description);
    }

    if (tags.length > 0) {
      for (const tag of tags) {
        await this.chargeTagsInput.fill(tag);
        await this.chargeTagsInput.press('Enter');
      }
    }

    await this.chargeSaveButton.click();
  }

  /**
   * Edit an existing charge/fee
   * @param {string} identifier
   * @param {{ name?: string, amount?: number|string, description?: string }} updates
   */
  async editCharge(identifier, updates) {
    const editBtn = this.getEditButtonForRow(identifier);
    await editBtn.click();
    await this.chargeDialog.waitFor({ state: 'visible', timeout: 5000 });

    if (updates.name) {
      await this.chargeNameInput.clear();
      await this.chargeNameInput.fill(updates.name);
    }
    if (updates.amount !== undefined) {
      await this.chargeAmountInput.clear();
      await this.chargeAmountInput.fill(String(updates.amount));
    }
    if (updates.description !== undefined) {
      await this.chargeDescriptionInput.clear();
      await this.chargeDescriptionInput.fill(updates.description);
    }

    await this.chargeSaveButton.click();
  }

  /**
   * Delete an existing charge/fee
   * @param {string} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteCharge(identifier, confirm = true) {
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
  CreateChargesPage,
  FeesPage: CreateChargesPage,
  ChargesPage: CreateChargesPage
};

