// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Leads page (/leads).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class LeadPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // ==========================================
    // 1. Primary Page Actions & Header Controls
    // ==========================================
    this.newLeadButton = page.getByRole('button', { name: /new lead|add lead/i });
    this.moreActionsButton = page.getByRole('button', { name: /more actions/i })
      .or(page.locator('button[aria-label="More actions"]'));
    this.leadSetupMenuItem = page.getByRole('menuitem', { name: /lead setup/i });

    // View toggle radios (Pipeline vs Setup)
    this.pipelineViewTab = page.getByTestId('leads-view-pipeline')
      .or(page.getByRole('radio', { name: /^leads$/i }));
    this.leadSetupTab = page.getByTestId('leads-view-setup')
      .or(page.getByRole('radio', { name: /lead setup/i }));

    // ==========================================
    // 2. Search & Search Type Tabs
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search lead...')
      .or(page.getByRole('textbox', { name: /search lead/i }));
    this.leadSearchTab = page.getByRole('tab', { name: /lead/i, exact: false });
    this.globalSearchTab = page.getByRole('tab', { name: /global/i, exact: false });

    // ==========================================
    // 3. Pipeline Stage Tabs (Status Filters)
    // ==========================================
    this.allTab = page.getByRole('tab', { name: /^all/i });
    this.overdueTab = page.getByRole('tab', { name: /^overdue/i });
    this.newTab = page.getByRole('tab', { name: /^new/i });
    this.contactedTab = page.getByRole('tab', { name: /^contacted/i });
    this.followUpTab = page.getByRole('tab', { name: /^follow-up/i });
    this.trialTab = page.getByRole('tab', { name: /^trial/i });
    this.wonTab = page.getByRole('tab', { name: /^won/i });
    this.lostTab = page.getByRole('tab', { name: /^lost/i });

    // ==========================================
    // 4. DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"]');
    this.tableRows = page.locator('.MuiDataGrid-row, [role="row"]');
    this.tableCells = page.locator('.MuiDataGrid-cell, [role="gridcell"]');

    // Column Headers
    this.colHeaderLead = page.getByRole('columnheader', { name: /^lead$/i });
    this.colHeaderStage = page.getByRole('columnheader', { name: /^stage$/i });
    this.colHeaderSource = page.getByRole('columnheader', { name: /^source$/i });
    this.colHeaderNextFollowUp = page.getByRole('columnheader', { name: /^next follow-up/i });
    this.colHeaderAssignedTo = page.getByRole('columnheader', { name: /^assigned to/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /^actions/i });

    // Row Actions
    this.rowWhatsappButton = page.locator('button[aria-label="WhatsApp"], a[aria-label="WhatsApp"]');
    this.rowCallButton = page.locator('button[aria-label="Call"], a[aria-label="Call"]');
    this.rowMoreButton = page.locator('button[aria-label="more"]');

    // Context Menu Items from 3-dots
    this.menuItemConvert = page.getByRole('menuitem', { name: /convert/i });
    this.menuItemDelete = page.getByRole('menuitem', { name: /delete lead/i });

    // ==========================================
    // 5. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i });
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i });
    this.rowsPerPageSelect = page.getByRole('combobox', { name: /rows per page/i })
      .or(page.locator('.MuiTablePagination-select'));

    // ==========================================
    // 6. Create Lead Dialog Form Elements
    // ==========================================
    this.createLeadDialog = page.getByRole('dialog');
    this.dialogTitle = page.getByRole('heading', { name: /create lead/i });

    this.inputName = page.locator('input[name="name"]')
      .or(page.getByRole('textbox', { name: /name/i }));
    this.inputPhone = page.locator('input[name="phone"]')
      .or(page.getByRole('textbox', { name: /phone/i }));
    this.inputEmail = page.locator('input[name="email"]')
      .or(page.getByRole('textbox', { name: /email/i }));
    this.inputAge = page.locator('input[name="age"]')
      .or(page.getByRole('textbox', { name: /age/i }));

    // Dropdowns / Comboboxes in modal
    this.selectGender = page.locator('input[name="gender"]').locator('..').locator('[role="combobox"]')
      .or(page.getByRole('combobox', { name: /gender/i }));
    this.selectSource = page.locator('input[name="source"]').locator('..').locator('[role="combobox"]')
      .or(page.getByRole('combobox', { name: /source/i }));
    this.selectStage = page.locator('input[name="stage"]').locator('..').locator('[role="combobox"]')
      .or(page.getByRole('combobox', { name: /stage/i }));
    this.selectPriority = page.locator('input[name="priority"]').locator('..').locator('[role="combobox"]')
      .or(page.getByRole('combobox', { name: /priority/i }));
    this.selectPreferredTime = page.locator('input[name="preferredTime"]').locator('..').locator('[role="combobox"]')
      .or(page.getByRole('combobox', { name: /preferred time/i }));

    // Additional info
    this.inputNextFollowUpDate = page.getByPlaceholder('DD MMMM YYYY')
      .or(page.getByRole('textbox', { name: /next follow-up/i }));
    this.inputArea = page.locator('input[name="area"]');
    this.inputCity = page.locator('input[name="city"]')
      .or(page.getByRole('textbox', { name: /city/i }));
    this.inputNotes = page.locator('textarea[name="notes"]');

    // Dialog Actions
    this.submitLeadButton = page.getByRole('button', { name: /create lead/i });
    this.cancelLeadButton = page.getByRole('button', { name: /cancel/i });
    this.closeDialogButton = page.getByRole('button', { name: /close/i });
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates to the Leads page.
   */
  async goto() {
    await this.navigate('/leads');
  }

  /**
   * Search leads by name, phone, or email.
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.fill(query);
    await this.page.keyboard.press('Enter');
    await this.waitForAppReady();
  }

  /**
   * Filter leads by pipeline stage tab.
   * @param {'all' | 'overdue' | 'new' | 'contacted' | 'follow-up' | 'trial' | 'won' | 'lost'} stage
   */
  async selectStageTab(stage) {
    const tabMap = {
      all: this.allTab,
      overdue: this.overdueTab,
      new: this.newTab,
      contacted: this.contactedTab,
      'follow-up': this.followUpTab,
      trial: this.trialTab,
      won: this.wonTab,
      lost: this.lostTab,
    };
    const tab = tabMap[stage.toLowerCase()] || this.allTab;
    await tab.click();
    await this.waitForAppReady();
  }

  /**
   * Opens the Create Lead modal.
   */
  async openNewLeadModal() {
    await this.newLeadButton.click();
    await expect(this.createLeadDialog).toBeVisible({ timeout: 10000 });
  }

  /**
   * Creates a new lead with specified details.
   * @param {Object} leadData
   * @param {string} leadData.name
   * @param {string} leadData.phone
   * @param {string} [leadData.email]
   * @param {string} [leadData.city]
   * @param {string} [leadData.notes]
   */
  async createLead(leadData) {
    await this.openNewLeadModal();

    if (leadData.name) await this.inputName.fill(leadData.name);
    if (leadData.phone) await this.inputPhone.fill(leadData.phone);
    if (leadData.email) await this.inputEmail.fill(leadData.email);
    if (leadData.city) await this.inputCity.fill(leadData.city);
    if (leadData.notes) await this.inputNotes.fill(leadData.notes);

    await this.submitLeadButton.click();
    await this.waitForAppReady();
  }

  /**
   * Opens the 3-dots row menu for a specific lead row.
   * @param {number} rowIndex
   */
  async openRowMenu(rowIndex) {
    const row = this.getRowByIndex(rowIndex);
    const moreBtn = row.locator('button[aria-label="more"]');
    await moreBtn.click();
    await expect(this.menuItemConvert).toBeVisible({ timeout: 5000 });
  }

  /**
   * Deletes a lead by row index via the row action menu.
   * @param {number} rowIndex
   */
  async deleteLeadByRow(rowIndex) {
    await this.openRowMenu(rowIndex);
    await this.menuItemDelete.click();
    await this.waitForAppReady();
  }

  /**
   * Retrieve a row by index.
   * @param {number} index
   */
  getRowByIndex(index) {
    return this.tableRows.nth(index);
  }

  /**
   * Retrieve a row matching text.
   * @param {string | RegExp} text
   */
  getRowByText(text) {
    return this.tableRows.filter({ hasText: text });
  }
}

module.exports = { LeadPage };

