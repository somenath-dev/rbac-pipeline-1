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
    this.tableRows = page.locator('.MuiDataGrid-row');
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
    // 6. Lead Details Drawer, Detail Header & Bottom Action Bar
    // ==========================================
    this.leadDetailsDrawer = page.locator('.MuiDrawer-paperAnchorRight:visible, [role="dialog"]:visible')
      .filter({ hasText: /Lead Details|Pipeline Progress/i });
    this.leadDetailHeader = this.leadDetailsDrawer.locator('header').first();
    this.leadDetailHeaderName = this.leadDetailHeader.locator('.lead-cell-name, p.lead-cell-name, p').first();
    this.leadDetailHeaderPhone = this.leadDetailHeader.locator('span.MuiTypography-caption, span')
      .filter({ hasText: /\+?\d{6,}/ })
      .first();
    this.bottomEditButton = this.leadDetailsDrawer.getByRole('button', { name: /^edit$/i });
    this.headerDeleteButton = this.leadDetailsDrawer.locator('button[aria-label="Delete lead"]');
    this.bottomDeleteButton = this.leadDetailsDrawer.getByRole('button', { name: /^delete$/i });
    this.closeLeadDrawerButton = this.leadDetailsDrawer.locator('button[aria-label="Close lead"]');

    // Delete Lead Confirmation Dialog
    this.deleteLeadConfirmDialog = page.locator('[role="dialog"]:visible, [role="alertdialog"]:visible')
      .filter({ hasText: /delete lead|cannot be undone/i });
    this.confirmDeleteLeadButton = this.deleteLeadConfirmDialog.getByRole('button', { name: /^delete$/i });

    // ==========================================
    // 7. Create / Edit Lead Dialog Form Elements
    // ==========================================
    this.leadFormDialog = page.locator('[role="dialog"]:visible')
      .filter({ has: page.locator('input[name="name"]') });
    this.createLeadDialog = this.leadFormDialog;
    this.dialogTitle = this.leadFormDialog.getByRole('heading', { name: /create lead|edit lead/i });

    this.inputName = this.leadFormDialog.locator('input[name="name"]')
      .or(page.getByRole('textbox', { name: /^name/i }));
    this.inputPhone = this.leadFormDialog.locator('input[name="phone"]')
      .or(page.getByRole('textbox', { name: /phone/i }));
    this.inputEmail = this.leadFormDialog.locator('input[name="email"]')
      .or(page.getByRole('textbox', { name: /email/i }));
    this.inputAge = this.leadFormDialog.locator('input[name="age"]')
      .or(page.getByRole('textbox', { name: /age/i }));

    // Dropdowns / Comboboxes in modal
    this.selectGender = this.leadFormDialog.locator('input[name="gender"]').locator('..').locator('[role="combobox"]');
    this.selectSource = this.leadFormDialog.locator('input[name="source"]').locator('..').locator('[role="combobox"]');
    this.selectInterestedIn = this.leadFormDialog.locator('input[name="interestedIn"]').locator('..').locator('[role="combobox"]');
    this.selectPreferredTime = this.leadFormDialog.locator('input[name="preferredTime"]').locator('..').locator('[role="combobox"]');
    this.selectAssignedTo = this.leadFormDialog.locator('input[role="combobox"]');
    this.selectStage = this.leadFormDialog.locator('input[name="stage"]').locator('..').locator('[role="combobox"]');
    this.selectPriority = this.leadFormDialog.locator('input[name="priority"]').locator('..').locator('[role="combobox"]');

    // Additional info
    this.chooseFollowUpDateButton = this.leadFormDialog.locator('button[aria-label*="Choose date" i]');
    this.inputNextFollowUpDate = this.leadFormDialog.getByPlaceholder('DD MMMM YYYY')
      .or(page.getByRole('textbox', { name: /next follow-up/i }));
    this.inputArea = this.leadFormDialog.locator('input[name="area"]');
    this.inputCity = this.leadFormDialog.locator('input[name="city"]')
      .or(page.getByRole('textbox', { name: /city/i }));
    this.inputNotes = this.leadFormDialog.locator('textarea[name="notes"]');

    // Dialog Actions
    this.submitLeadButton = this.leadFormDialog.getByRole('button', { name: /^create lead$/i });
    this.updateLeadButton = this.leadFormDialog.getByRole('button', { name: /^update lead$/i });
    this.cancelLeadButton = this.leadFormDialog.getByRole('button', { name: /^cancel$/i });
    this.closeDialogButton = this.leadFormDialog.getByRole('button', { name: /close/i });
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates to the Leads page and dismisses any post-login modal.
   */
  async goto() {
    await this.navigate('/leads');
    await this.dismissBannerIfPresent();
  }

  /**
   * Clears any active search query in the lead search bar.
   */
  async clearSearch() {
    const input = this.searchInput.first();
    if (await input.isVisible({ timeout: 2000 }).catch(() => false)) {
      await input.clear().catch(() => {});
      await this.page.keyboard.press('Enter').catch(() => {});
      await this.waitForAppReady();
      await this.page.waitForTimeout(400);
    }
  }

  /**
   * Search leads by name, phone, or email.
   * @param {string} query
   */
  async search(query) {
    const input = this.searchInput.first();
    await expect(input).toBeVisible({ timeout: 10000 });
    await input.clear().catch(() => {});
    await input.fill(query);
    await this.page.keyboard.press('Enter');
    await this.waitForAppReady();
    await this.page.waitForTimeout(500);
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
    await tab.first().click();
    await this.waitForAppReady();
  }

  /**
   * Opens the Create Lead modal.
   */
  async openNewLeadModal() {
    await expect(this.newLeadButton.first()).toBeVisible({ timeout: 10000 });
    await this.newLeadButton.first().click();
    await expect(this.leadFormDialog.first()).toBeVisible({ timeout: 10000 });
  }

  /**
   * Selects an option inside a MUI Select combobox within the Create/Edit Lead modal.
   * For multi-select menus (such as Interested In), closes the backdrop without pressing Escape
   * so the outer form dialog stays open.
   *
   * @param {import('@playwright/test').Locator} comboLocator
   * @param {string | RegExp} optionName
   * @param {boolean} [isMultiSelect=false]
   */
  async selectMuiOption(comboLocator, optionName, isMultiSelect = false) {
    const combo = comboLocator.first();
    await combo.scrollIntoViewIfNeeded().catch(() => {});
    await expect(combo).toBeVisible({ timeout: 5000 });
    await combo.click();
    await this.page.waitForTimeout(250);

    const pattern = typeof optionName === 'string' ? new RegExp(`^${optionName}$`, 'i') : optionName;
    const option = this.page.getByRole('option', { name: pattern }).first();
    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();
    await this.page.waitForTimeout(250);

    if (isMultiSelect) {
      const backdrop = this.page.locator('#menu-interestedIn .MuiBackdrop-root, .MuiPopover-root .MuiBackdrop-root').last();
      if (await backdrop.isVisible({ timeout: 500 }).catch(() => false)) {
        await backdrop.click({ position: { x: 5, y: 5 }, force: true });
        await backdrop.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
      }
    }
    await this.page.waitForTimeout(150);
  }

  /**
   * Fills out Create Lead or Edit Lead form fields.
   * Supports all fields present in the ScoreFit Lead modal.
   *
   * @param {Object} leadData
   * @param {string} [leadData.name]
   * @param {string} [leadData.phone]
   * @param {string} [leadData.email]
   * @param {string | RegExp} [leadData.gender]
   * @param {string | number} [leadData.age]
   * @param {string | RegExp} [leadData.source]
   * @param {string | RegExp} [leadData.interestedIn]
   * @param {string | RegExp} [leadData.preferredTime]
   * @param {boolean} [leadData.pickFollowUpDate]
   * @param {string | RegExp} [leadData.assignedTo]
   * @param {number} [leadData.assignedToIndex]
   * @param {string} [leadData.area]
   * @param {string} [leadData.city]
   * @param {string} [leadData.notes]
   * @param {string | RegExp} [leadData.stage]
   * @param {string | RegExp} [leadData.priority]
   * @returns {Promise<{ assignedToName: string, followUpDateValue: string }>}
   */
  async fillLeadDetails(leadData) {
    let assignedToName = '';
    let followUpDateValue = '';

    if (leadData.name !== undefined) {
      await this.inputName.first().clear().catch(() => {});
      await this.inputName.first().fill(leadData.name);
    }
    if (leadData.phone !== undefined) {
      await this.inputPhone.first().clear().catch(() => {});
      await this.inputPhone.first().fill(leadData.phone);
    }
    if (leadData.email !== undefined) {
      await this.inputEmail.first().clear().catch(() => {});
      await this.inputEmail.first().fill(leadData.email);
    }
    if (leadData.gender) {
      await this.selectMuiOption(this.selectGender, leadData.gender);
    }
    if (leadData.age !== undefined) {
      await this.inputAge.first().clear().catch(() => {});
      await this.inputAge.first().fill(String(leadData.age));
    }
    if (leadData.source) {
      await this.selectMuiOption(this.selectSource, leadData.source);
    }
    if (leadData.interestedIn) {
      await this.selectMuiOption(this.selectInterestedIn, leadData.interestedIn, true);
    }
    if (leadData.preferredTime) {
      await this.selectMuiOption(this.selectPreferredTime, leadData.preferredTime);
    }

    if (leadData.pickFollowUpDate) {
      const dateBtn = this.chooseFollowUpDateButton.first();
      await dateBtn.scrollIntoViewIfNeeded().catch(() => {});
      await expect(dateBtn).toBeVisible({ timeout: 5000 });
      await dateBtn.click();
      await this.page.waitForTimeout(400);

      const enabledDays = this.page.locator('.MuiPickersDay-root:visible:enabled');
      const dayCount = await enabledDays.count().catch(() => 0);
      if (dayCount > 0) {
        const pickIdx = dayCount > 2 ? dayCount - 2 : 0;
        await enabledDays.nth(pickIdx).click();
        await this.page.locator('.MuiDateCalendar-root:visible').waitFor({ state: 'hidden', timeout: 2500 }).catch(() => {});
        await this.page.waitForTimeout(200);
        followUpDateValue = (await this.inputNextFollowUpDate.first().inputValue().catch(() => '')).trim();
      }
    }

    if (leadData.assignedTo || leadData.assignedToIndex !== undefined) {
      const combo = this.selectAssignedTo.first();
      await combo.scrollIntoViewIfNeeded().catch(() => {});
      if (await combo.isVisible({ timeout: 2000 }).catch(() => false)) {
        await combo.click();
        await this.page.waitForTimeout(400);
        const options = this.page.getByRole('option');
        if (await options.first().isVisible({ timeout: 2500 }).catch(() => false)) {
          const targetOpt = leadData.assignedTo
            ? this.page.getByRole('option', { name: leadData.assignedTo }).first()
            : options.nth(leadData.assignedToIndex || 0);
          if (await targetOpt.isVisible({ timeout: 2000 }).catch(() => false)) {
            assignedToName = (await targetOpt.innerText().catch(() => '')).trim();
            await targetOpt.click();
            await this.page.waitForTimeout(200);
          } else {
            await this.inputArea.first().click().catch(() => {});
          }
        } else {
          await this.inputArea.first().click().catch(() => {});
        }
      }
    }

    if (leadData.area !== undefined) {
      await this.inputArea.first().scrollIntoViewIfNeeded().catch(() => {});
      await this.inputArea.first().clear().catch(() => {});
      await this.inputArea.first().fill(leadData.area);
    }
    if (leadData.city !== undefined) {
      await this.inputCity.first().scrollIntoViewIfNeeded().catch(() => {});
      await this.inputCity.first().clear().catch(() => {});
      await this.inputCity.first().fill(leadData.city);
    }
    if (leadData.notes !== undefined) {
      await this.inputNotes.first().scrollIntoViewIfNeeded().catch(() => {});
      await this.inputNotes.first().clear().catch(() => {});
      await this.inputNotes.first().fill(leadData.notes);
    }
    if (leadData.stage) {
      await this.selectMuiOption(this.selectStage, leadData.stage);
    }
    if (leadData.priority) {
      await this.selectMuiOption(this.selectPriority, leadData.priority);
    }

    return { assignedToName, followUpDateValue };
  }

  /**
   * Creates a new lead with specified details and waits for the Create Lead modal to close.
   * @param {Object} leadData
   */
  async createLead(leadData) {
    await this.openNewLeadModal();
    const meta = await this.fillLeadDetails(leadData);
    await expect(this.submitLeadButton.first()).toBeVisible({ timeout: 5000 });
    await this.submitLeadButton.first().click();
    await expect(this.leadFormDialog.first()).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
    return meta;
  }

  /**
   * Opens the Lead Details drawer/dialog for a matching lead row or name.
   * @param {string | import('@playwright/test').Locator} identifier
   */
  async openLeadDetails(identifier) {
    const row = typeof identifier === 'string'
      ? this.getRowByText(identifier).first()
      : identifier.first();
    await expect(row).toBeVisible({ timeout: 15000 });

    const nameCell = row.locator('[role="gridcell"]').first().locator('p, span, div').first();
    if (await nameCell.isVisible({ timeout: 2000 }).catch(() => false)) {
      await nameCell.click();
    } else {
      await row.click();
    }

    await this.waitForAppReady();
    await expect(this.leadDetailsDrawer.first()).toBeVisible({ timeout: 10000 });
    return this.leadDetailsDrawer.first();
  }

  /**
   * Asserts that the Lead Details dialog's Detail Header (<header>) displays the expected name and phone number.
   * @param {string} expectedName
   * @param {string} expectedPhone
   */
  async expectDetailHeader(expectedName, expectedPhone) {
    await expect(this.leadDetailsDrawer.first()).toBeVisible({ timeout: 10000 });
    await expect(this.leadDetailHeader).toBeVisible({ timeout: 10000 });
    await expect(this.leadDetailHeaderName).toContainText(expectedName, { ignoreCase: true });
    await expect(this.leadDetailHeader).toContainText(expectedPhone);
  }

  /**
   * Finds and clicks the Edit button in the Lead Details dialog's Bottom Action Bar,
   * waiting for the Edit Lead form modal to open.
   */
  async openEditFromBottomActionBar() {
    const editBtn = this.bottomEditButton.first();
    await editBtn.scrollIntoViewIfNeeded().catch(() => {});
    await expect(editBtn).toBeVisible({ timeout: 10000 });
    await expect(editBtn).toBeEnabled({ timeout: 5000 });
    await editBtn.click();
    await this.waitForAppReady();
    await expect(this.leadFormDialog.first()).toBeVisible({ timeout: 10000 });
    await expect(this.updateLeadButton.first()).toBeVisible({ timeout: 5000 });
    return this.leadFormDialog.first();
  }

  /**
   * Clicks Update Lead inside the Edit Lead modal and waits for save completion.
   */
  async saveLeadChanges() {
    await expect(this.updateLeadButton.first()).toBeVisible({ timeout: 5000 });
    await expect(this.updateLeadButton.first()).toBeEnabled({ timeout: 5000 });
    await this.updateLeadButton.first().click();
    await expect(this.leadFormDialog.first()).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }

  /**
   * Closes the Lead Details drawer cleanly.
   */
  async closeLeadDetails() {
    const closeBtn = this.closeLeadDrawerButton.first();
    if (await closeBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await closeBtn.click();
    } else {
      await this.page.keyboard.press('Escape').catch(() => {});
    }
    await expect(this.leadDetailsDrawer.first()).toBeHidden({ timeout: 10000 }).catch(() => {});
  }

  /**
   * Clicks the Delete button in the Lead Details drawer Bottom Action Bar (or header),
   * confirms the "Delete lead" confirmation dialog, and waits for drawer closure.
   */
  async deleteLeadFromDetailsDrawer() {
    const deleteBtn = this.bottomDeleteButton.or(this.headerDeleteButton).first();
    await deleteBtn.scrollIntoViewIfNeeded().catch(() => {});
    await expect(deleteBtn).toBeVisible({ timeout: 10000 });
    await expect(deleteBtn).toBeEnabled({ timeout: 5000 });
    await deleteBtn.click();

    await expect(this.deleteLeadConfirmDialog.first()).toBeVisible({ timeout: 10000 });
    await expect(this.confirmDeleteLeadButton.first()).toBeVisible({ timeout: 5000 });
    await this.confirmDeleteLeadButton.first().click();

    await expect(this.deleteLeadConfirmDialog.first()).toBeHidden({ timeout: 15000 });
    await expect(this.leadDetailsDrawer.first()).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }

  /**
   * Opens the 3-dots row menu for a specific lead row index or locator.
   * @param {number | import('@playwright/test').Locator} rowIdentifier
   */
  async openRowMenu(rowIdentifier) {
    const row = typeof rowIdentifier === 'number'
      ? this.getRowByIndex(rowIdentifier)
      : rowIdentifier.first();
    const moreBtn = row.locator('button[aria-label="more"]').first();
    await expect(moreBtn).toBeVisible({ timeout: 5000 });
    await moreBtn.click();
    await expect(this.menuItemConvert).toBeVisible({ timeout: 5000 });
  }

  /**
   * Deletes a lead by row index or locator via the row action menu and confirms the dialog.
   * @param {number | import('@playwright/test').Locator} rowIdentifier
   */
  async deleteLeadByRow(rowIdentifier) {
    await this.openRowMenu(rowIdentifier);
    await expect(this.menuItemDelete.first()).toBeVisible({ timeout: 5000 });
    await this.menuItemDelete.first().click();

    if (await this.deleteLeadConfirmDialog.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      await this.confirmDeleteLeadButton.first().click();
      await expect(this.deleteLeadConfirmDialog.first()).toBeHidden({ timeout: 15000 });
    }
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

