// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Members page (/members).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class MembersPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // ==========================================
    // 1. Primary Page Actions & Header Controls
    // ==========================================
    this.addMemberButton = page.getByRole('button', { name: /add member/i });
    this.moreActionsButton = page.getByRole('button', { name: /more actions/i })
      .or(page.locator('button[aria-label="More actions"]'));
    this.importMenuItem = page.getByRole('menuitem', { name: /import/i });
    this.exportMenuItem = page.getByRole('menuitem', { name: /export/i });
    this.configureDetailsMenuItem = page.getByRole('menuitem', { name: /configure member details/i });
    this.goToSubscriptionsMenuItem = page.getByRole('menuitem', { name: /go to subscriptions/i });

    // ==========================================
    // 2. Search & Search Type Tabs
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search member...')
      .or(page.getByRole('textbox', { name: /search member/i }));
    this.memberSearchTab = page.getByRole('tab', { name: /member/i, exact: false });
    this.globalSearchTab = page.getByRole('tab', { name: /global/i, exact: false });

    // ==========================================
    // 3. Status Filter Tabs
    // ==========================================
    this.allMembersTab = page.getByRole('radio', { name: /^all/i })
      .or(page.getByRole('tab', { name: /^all/i }))
      .or(page.locator('label, button, [role="radio"]').filter({ hasText: /^all/i }));
    this.activeMembersTab = page.getByRole('radio', { name: /^active/i })
      .or(page.getByRole('tab', { name: /^active/i }))
      .or(page.locator('label, button, [role="radio"]').filter({ hasText: /^active/i }));
    this.inactiveMembersTab = page.getByRole('radio', { name: /^inactive/i })
      .or(page.getByRole('tab', { name: /^inactive/i }))
      .or(page.locator('label, button, [role="radio"]').filter({ hasText: /^inactive/i }));
    this.expiredMembersTab = page.getByRole('radio', { name: /^expired/i })
      .or(page.getByRole('tab', { name: /^expired/i }))
      .or(page.locator('label, button, [role="radio"]').filter({ hasText: /^expired/i }));

    // ==========================================
    // 4. DataGrid & Table Elements
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = page.locator('.MuiDataGrid-row');
    this.tableCells = page.locator('.MuiDataGrid-cell');
    this.tableVirtualScroller = page.locator('.MuiDataGrid-virtualScroller, [role="grid"] .MuiDataGrid-virtualScroller');

    // Column Headers
    this.colHeaderMember = page.getByRole('columnheader', { name: /member/i });
    this.colHeaderCode = page.getByRole('columnheader', { name: /code/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderMobileApp = page.getByRole('columnheader', { name: /mobile app/i });
    this.colHeaderTags = page.getByRole('columnheader', { name: /tags/i });
    this.colHeaderExpiry = page.getByRole('columnheader', { name: /expiry/i });
    this.colHeaderPlan = page.getByRole('columnheader', { name: /plan/i });
    this.colHeaderLastVisit = page.getByRole('columnheader', { name: /last visit/i });
    this.colHeaderJoinDate = page.getByRole('columnheader', { name: /join date/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /action/i });

    // Row Actions & Cell Elements
    this.rowSellButton = page.locator('button[aria-label="Sell"], svg[data-icon="shopping-cart"]');
    this.memberCellName = page.locator('p.member-cell-name, .member-cell-name');
    this.rowDeleteButton = page.getByRole('button', { name: /delete/i })
      .or(page.locator('button[aria-label="Delete"], [data-testid*="delete"]'));
    this.rowArchiveButton = page.getByRole('button', { name: /archive/i })
      .or(page.locator('button[aria-label="Archive"], [data-testid*="archive"]'));
    this.popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
    this.menuItemEdit = page.getByRole('menuitem', { name: /^edit$/i })
      .or(this.popoverMenu.getByRole('menuitem', { name: /^edit$/i }));
    this.menuItemDelete = page.getByRole('menuitem', { name: /delete member|^delete$/i })
      .or(this.popoverMenu.getByRole('menuitem', { name: /delete/i }));
    this.deleteMemberDialog = page.getByRole('dialog').filter({ hasText: /delete member\??/i });
    this.deleteConfirmCheckbox = this.deleteMemberDialog.locator('input[type="checkbox"]');
    this.confirmDeleteMemberButton = this.deleteMemberDialog.getByRole('button', { name: /^delete member$/i });

    // ==========================================
    // 5. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i });
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i });
    this.rowsPerPageSelect = page.getByRole('combobox', { name: /rows per page/i })
      .or(page.locator('.MuiTablePagination-select'));

    // ==========================================
    // 6. Add Member Drawer / Modal Form Elements
    // ==========================================
    this.addMemberDialog = page.getByRole('dialog')
      .or(page.locator('.MuiDrawer-root, [role="presentation"]'));
    this.inputName = page.locator('input[name="name"]')
      .or(page.getByRole('textbox', { name: /^name/i }));
    this.inputPhone = page.locator('input[name="phone"]')
      .or(page.getByRole('textbox', { name: /phone/i }));
    this.inputJoinDate = page.getByPlaceholder('DD/MM/YYYY').first();
    this.inputEmail = page.locator('input[name="email"]')
      .or(page.getByRole('textbox', { name: /email/i }));
    this.inputTags = page.getByPlaceholder('Type and press Enter');
    this.inputDob = page.getByPlaceholder('DD/MM/YYYY').nth(1);
    this.inputProfession = page.locator('input[name="profession"]')
      .or(page.getByRole('textbox', { name: /profession/i }));

    // Gender Options
    this.genderMaleBtn = page.getByRole('button', { name: /^male$/i })
      .or(page.locator('button[aria-label="Gender Male"]'));
    this.genderFemaleBtn = page.getByRole('button', { name: /^female$/i })
      .or(page.locator('button[aria-label="Gender Female"]'));
    this.genderOtherBtn = page.getByRole('button', { name: /^other$/i })
      .or(page.locator('button[aria-label="Gender Other"]'));

    // Height & Weight
    this.heightCmBtn = page.getByRole('button', { name: /cm/i, exact: true });
    this.heightFtInBtn = page.getByRole('button', { name: /ft\/in/i, exact: true });
    this.inputHeight = page.getByPlaceholder('e.g. 173')
      .or(page.getByRole('textbox', { name: /height/i }));
    this.inputWeight = page.getByRole('spinbutton', { name: /weight/i })
      .or(page.locator('input[name="weightKg"]'));

    // Address & Location
    this.inputAddress1 = page.locator('textarea[name="address"]');
    this.inputAddress2 = page.locator('textarea[name="address2"]');
    this.inputCity = page.getByRole('textbox', { name: /city/i });
    this.inputState = page.locator('input[name="state"]')
      .or(page.getByRole('combobox', { name: /state/i }));

    // Guardians & Emergency
    this.inputGuardianName = page.getByRole('textbox', { name: /guardian name/i });
    this.inputGuardianPhone = page.getByRole('textbox', { name: /guardian mobile/i });
    this.inputEmergencyContact = page.getByRole('textbox', { name: /emergency contact/i });
    this.inputNotes = page.locator('textarea[name="notes"]');

    // Dialog Submit & Dismiss Buttons
    this.submitMemberButton = page.getByRole('button', { name: /create member/i });
    this.notNowButton = page.getByRole('button', { name: /not now/i });
    this.cancelMemberButton = page.getByRole('button', { name: /cancel/i });
    this.closeDialogButton = page.getByRole('button', { name: /close/i });

    // Notification & Feedback Elements
    this.forbiddenNotification = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root')
      .filter({ hasText: /403|forbidden/i })
      .or(page.getByText(/403\s*forbidden/i));

    // ==========================================
    // 7. Member Profile / Details Drawer & Dialog
    // ==========================================
    this.memberDetailsDrawer = page.locator('.MuiDrawer-paperAnchorRight, [role="dialog"], .member-profile-drawer')
      .filter({ hasText: /member details|profile|membership|status|overview|trainings/i })
      .or(page.locator('.MuiDrawer-paperAnchorRight'));
    this.memberProfileDrawer = page.locator('.MuiDrawer-paperAnchorRight, [role="dialog"]')
      .filter({ hasText: /MEMBERSHIP|Overview|Trainings|Insights/i });
    this.memberTabList = this.memberProfileDrawer.locator('[role="radiogroup"]').first();
    this.trainingsTab = this.memberProfileDrawer.locator('[data-testid="member-tab-trainings"]')
      .or(this.memberProfileDrawer.locator('button[role="radio"], button').filter({ hasText: /^trainings$/i }));
    this.sessionPlansTab = this.memberProfileDrawer.locator('[data-testid="member-tab-session-plans"], [data-testid*="session"]')
      .or(this.memberProfileDrawer.locator('button[role="radio"], button').filter({ hasText: /^session plans$/i }));
    this.assignStepDialog = page.locator('.MuiDialog-paper:visible, [role="dialog"]:visible')
      .filter({ hasText: /step 2 of 2|assign to/i });
    this.confirmAssignToMemberButton = this.assignStepDialog.locator('button:visible')
      .filter({ hasText: /^assign to /i });
    this.memberProfileHeader = page.locator('h6, h5, .MuiTypography-h6, .member-header-name');
    this.currentPlanBadge = page.locator('[data-field="planName"], .plan-badge, [data-testid="current-plan"]');

    // Edit Membership Package & Assign Personal Trainer Controls
    this.editPlanButton = page.getByRole('button', { name: /edit plan|change plan|edit package|assign plan|edit/i })
      .or(page.locator('button[aria-label*="plan" i], [data-testid="edit-plan-btn"]'));
    this.planSelect = page.getByRole('combobox', { name: /plan|package|membership/i })
      .or(page.locator('input[name="planId"], [name="plan"], #plan-select, [data-testid="plan-select"]'));
    this.trainerSelect = page.getByRole('combobox', { name: /trainer|personal trainer|assign trainer/i })
      .or(page.locator('input[name="trainerId"], [name="trainer"], #trainer-select, [data-testid="trainer-select"]'));
    this.savePlanButton = page.getByRole('button', { name: /save|update|confirm/i })
      .filter({ hasNotText: /cancel/i })
      .or(page.locator('button[type="submit"]'));
    this.cancelPlanButton = page.getByRole('button', { name: /cancel/i });

    // Member Profile Edit Controls
    this.editMemberButton = this.memberDetailsDrawer.getByRole('button', { name: /edit member|edit/i })
      .or(this.memberDetailsDrawer.locator('button[aria-label*="edit" i]'))
      .or(this.memberDetailsDrawer.locator('button[data-testid*="edit" i]'))
      .or(this.memberDetailsDrawer.locator('button:has(svg[data-testid*="Edit" i]), button:has(svg[data-icon="edit"]), button:has(svg.lucide-edit), button:has(svg.lucide-pencil)'))
      .or(this.memberDetailsDrawer.locator('.MuiIconButton-root:has(svg)'))
      .or(page.getByRole('button', { name: /edit member/i }));
    this.editProfileButton = this.editMemberButton;
    this.editMemberDialog = page.getByRole('dialog', { name: /edit member/i })
      .or(page.getByRole('dialog').filter({ has: page.getByRole('heading', { name: /edit member/i }) }))
      .or(page.locator('.MuiDialog-root, [role="dialog"], .MuiDrawer-paper').filter({ hasText: /edit member/i }));
    this.saveChangesButton = this.editMemberDialog.getByRole('button', { name: /save changes/i })
      .or(page.getByRole('button', { name: /save changes/i }))
      .or(page.locator('button[type="submit"]'));
    this.saveProfileButton = this.saveChangesButton;

    // Activity Log / Audit Trail Controls
    this.activityLogTab = page.getByRole('tab', { name: /activity log|history|logs|timeline/i })
      .or(page.locator('button[role="tab"]:has-text("Activity"), button[role="tab"]:has-text("History")'));
    this.activityLogContainer = page.locator('.MuiTimeline-root, [data-testid="activity-log"], .activity-log-list, ul.activity-timeline');
    this.activityLogEntries = page.locator('.MuiTimelineItem-root, .activity-log-entry, .MuiListItem-root')
      .or(page.locator('[data-testid*="log-entry"]'));
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates to the Members page.
   */
  async goto() {
    await this.navigate('/members');
    await this.dismissBannerIfPresent();
  }

  /**
   * Search for members by keyword or code.
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.fill(query);
    await this.page.keyboard.press('Enter');
    await this.waitForAppReady();
  }

  /**
   * Clears the members search input cleanly.
   */
  async clearSearch() {
    await this.searchInput.waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.clear();
    await this.page.keyboard.press('Enter');
    await this.waitForAppReady();
  }

  /**
   * Switch between status filter tabs (All, Active, Inactive, Expired).
   * @param {'all' | 'active' | 'inactive' | 'expired'} status
   */
  async selectStatusTab(status) {
    switch (status.toLowerCase()) {
      case 'active':
        await this.activeMembersTab.click();
        break;
      case 'inactive':
        await this.inactiveMembersTab.click();
        break;
      case 'expired':
        await this.expiredMembersTab.click();
        break;
      case 'all':
      default:
        await this.allMembersTab.click();
        break;
    }
    await this.waitForAppReady();
  }

  /**
   * Open the Add Member dialog.
   */
  async openAddMemberDialog() {
    await this.addMemberButton.click();
    await expect(this.addMemberDialog).toBeVisible({ timeout: 10000 });
  }

  /**
   * Fills out the member creation form.
   * @param {Object} details
   */
  async fillMemberDetails(details) {
    if (details.name) await this.inputName.fill(details.name);
    if (details.phone) await this.inputPhone.fill(details.phone);
    if (details.email) await this.inputEmail.fill(details.email);
    if (details.profession) await this.inputProfession.fill(details.profession);
    if (details.gender === 'female') {
      await this.genderFemaleBtn.click();
    } else if (details.gender === 'male') {
      await this.genderMaleBtn.click();
    }
    if (details.weight) await this.inputWeight.fill(String(details.weight));
    if (details.height) await this.inputHeight.fill(String(details.height));
    if (details.city) await this.inputCity.fill(details.city);
    if (details.guardianName) await this.inputGuardianName.fill(details.guardianName);
    if (details.guardianPhone) await this.inputGuardianPhone.fill(details.guardianPhone);
    if (details.emergencyContact) await this.inputEmergencyContact.fill(details.emergencyContact);
  }

  /**
   * Fills out the member edit dialogue form with name, phone number, and gender.
   * Matches exact DOM elements:
   * Name: <input name="name" autocomplete="name" pattern="[A-Za-z\s]*" ...> -> [textbox "Name"]
   * Phone: <input name="phone" autocomplete="tel" inputmode="numeric" ...> -> [textbox "Phone"]
   * Gender: button[aria-label="Gender Male" | "Gender Female" | "Gender Other"]
   * @param {{ name?: string, phone?: string, gender?: 'male' | 'female' | 'other' }} details
   */
  async fillEditMemberDetails(details) {
    const dialog = this.editMemberDialog.first();

    if (details.name) {
      const nameInput = dialog.getByRole('textbox', { name: /^name/i })
        .or(dialog.locator('input[name="name"], input[autocomplete="name"]'))
        .or(this.page.getByRole('textbox', { name: /^name/i }))
        .first();

      await expect(nameInput).toBeVisible({ timeout: 10000 });
      await nameInput.click();
      await this.page.keyboard.press('Control+A');
      await this.page.keyboard.press('Backspace');
      await nameInput.fill(details.name);
    }

    if (details.phone) {
      const phoneInput = dialog.getByRole('textbox', { name: /^phone/i })
        .or(dialog.locator('input[name="phone"], input[autocomplete="tel"]'))
        .or(this.page.getByRole('textbox', { name: /^phone/i }))
        .first();

      await expect(phoneInput).toBeVisible({ timeout: 10000 });
      await phoneInput.click();
      await this.page.keyboard.press('Control+A');
      await this.page.keyboard.press('Backspace');
      await phoneInput.fill(details.phone);
    }

    if (details.gender) {
      const normalized = details.gender.toLowerCase();
      const genderBtn = normalized === 'female'
        ? dialog.locator('button[aria-label="Gender Female"]').or(dialog.getByRole('button', { name: /^female$/i }))
        : (normalized === 'other'
          ? dialog.locator('button[aria-label="Gender Other"]').or(dialog.getByRole('button', { name: /^other$/i }))
          : dialog.locator('button[aria-label="Gender Male"]').or(dialog.getByRole('button', { name: /^male$/i })));

      await expect(genderBtn.first()).toBeVisible({ timeout: 5000 });
      await genderBtn.first().click();
    }
  }

  /**
   * Opens the Edit Member dialog for a given table row via the direct Edit icon or More actions menu.
   * Strictly skips the Sell button.
   * @param {import('@playwright/test').Locator} targetRow
   */
  async openEditDialogForRow(targetRow) {
    await this.scrollTableRight();

    const directEditBtn = this.getEditButtonForRow(targetRow).first();
    if (await directEditBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await directEditBtn.scrollIntoViewIfNeeded().catch(() => {});
      await directEditBtn.click({ timeout: 5000 });
    } else {
      const moreBtn = this.getMoreButtonForRow(targetRow).first();
      await expect(moreBtn).toBeVisible({ timeout: 10000 });
      await moreBtn.scrollIntoViewIfNeeded().catch(() => {});
      await moreBtn.click({ timeout: 5000 });

      const editMenuItem = this.page.getByRole('menuitem', { name: /edit member|edit details|^edit$/i })
        .or(this.page.locator('[role="menu"] [role="menuitem"], .MuiMenu-list [role="menuitem"]').filter({ hasText: /edit/i }))
        .first();
      await expect(editMenuItem).toBeVisible({ timeout: 5000 });
      await editMenuItem.click({ timeout: 5000 });
    }

    await this.waitForAppReady();
    await expect(this.editMemberDialog.first()).toBeVisible({ timeout: 15000 });
    return this.editMemberDialog.first();
  }

  /**
   * Opens the Delete Member confirmation dialog for a given table row via the direct Delete icon or More actions menu.
   * @param {import('@playwright/test').Locator} targetRow
   */
  async openDeleteDialogForRow(targetRow) {
    await this.scrollTableRight();

    const directDeleteBtn = this.getDeleteButtonForRow(targetRow).first();
    if (await directDeleteBtn.isVisible({ timeout: 1500 }).catch(() => false)) {
      await directDeleteBtn.scrollIntoViewIfNeeded().catch(() => {});
      await directDeleteBtn.click({ timeout: 5000 });
    } else {
      const moreBtn = this.getMoreButtonForRow(targetRow).first();
      await expect(moreBtn).toBeVisible({ timeout: 10000 });
      await moreBtn.scrollIntoViewIfNeeded().catch(() => {});
      await moreBtn.click({ timeout: 5000 });

      const deleteMenuItem = this.page.getByRole('menuitem', { name: /delete member|^delete$/i })
        .or(this.page.locator('[role="menu"] [role="menuitem"], .MuiMenu-list [role="menuitem"]').filter({ hasText: /delete/i }))
        .first();
      await expect(deleteMenuItem).toBeVisible({ timeout: 5000 });
      await deleteMenuItem.click({ timeout: 5000 });
    }

    await this.waitForAppReady();
    await expect(this.deleteMemberDialog.first()).toBeVisible({ timeout: 15000 });
    return this.deleteMemberDialog.first();
  }

  /**
   * Checks the confirmation checkbox inside the Delete Member dialog and clicks the Delete member confirm button.
   */
  async confirmDeleteMember() {
    const dialog = this.deleteMemberDialog.first();
    await expect(dialog).toBeVisible({ timeout: 10000 });

    const checkbox = this.deleteConfirmCheckbox.first();
    await expect(checkbox).toBeVisible({ timeout: 5000 });
    if (!(await checkbox.isChecked().catch(() => false))) {
      await checkbox.check({ timeout: 5000 });
    }

    const confirmBtn = this.confirmDeleteMemberButton.first();
    await expect(confirmBtn).toBeEnabled({ timeout: 5000 });
    await confirmBtn.click({ timeout: 5000 });
    await expect(dialog).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }

  /**
   * Open the More Actions menu and click Export.
   */
  async exportMembers() {
    await this.moreActionsButton.click();
    await expect(this.exportMenuItem).toBeVisible({ timeout: 5000 });
    await this.exportMenuItem.click();
  }

  /**
   * Retrieve a table row by zero-based index.
   * @param {number} index
   */
  getRowByIndex(index) {
    return this.tableRows.nth(index);
  }

  /**
   * Retrieve a table row matching a specific member name or code text.
   * @param {string | RegExp} nameOrCode
   */
  getRowByText(nameOrCode) {
    return this.tableRows.filter({ hasText: nameOrCode });
  }

  /**
   * Retrieve the member name typography element (<p class="member-cell-name">).
   * @param {string | RegExp} [name]
   */
  getMemberCellName(name) {
    const locator = this.memberCellName;
    if (!name) return locator;
    const regex = typeof name === 'string' ? new RegExp(name, 'i') : name;
    return locator.filter({ hasText: regex });
  }

  /**
   * Retrieve the delete button for a specific row or within the member table.
   * @param {string | RegExp | number | import('@playwright/test').Locator} [identifier]
   */
  getDeleteButtonForRow(identifier) {
    if (identifier !== undefined) {
      const row = typeof identifier === 'number'
        ? this.getRowByIndex(identifier)
        : (typeof identifier === 'object' && identifier.first ? identifier : this.getRowByText(identifier));
      return row.locator('button[aria-label*="delete" i], [data-testid*="delete" i]')
        .or(row.getByRole('button', { name: /delete/i }));
    }
    return this.rowDeleteButton;
  }

  /**
   * Retrieve the archive button for a specific row or within the member table.
   * @param {string | RegExp} [nameOrCode]
   */
  getArchiveButtonForRow(nameOrCode) {
    if (nameOrCode) {
      return this.getRowByText(nameOrCode).locator('button[aria-label="Archive"], [data-testid*="archive"]')
        .or(this.getRowByText(nameOrCode).getByRole('button', { name: /archive/i }));
    }
    return this.rowArchiveButton;
  }

  /**
   * Retrieve the edit button for a specific row or within the member table.
   * Strictly excludes the Sell button and shopping cart actions.
   * @param {string | RegExp | number | import('@playwright/test').Locator} [identifier]
   */
  getEditButtonForRow(identifier) {
    if (identifier !== undefined) {
      const row = typeof identifier === 'number'
        ? this.getRowByIndex(identifier)
        : (typeof identifier === 'object' && identifier.first ? identifier : this.getRowByText(identifier));
      return row.getByRole('button', { name: /edit member|edit details|^edit$/i })
        .or(row.locator('button[aria-label*="edit" i]'))
        .or(row.locator('button[data-testid*="edit" i]'))
        .or(row.locator('button:has(svg[data-testid*="Edit" i]), button:has(svg[data-icon="edit"]), button:has(svg.lucide-edit), button:has(svg.lucide-pencil)'))
        .or(row.locator('button:has-text("Edit")'))
        .filter({
          hasNot: this.page.locator('[aria-label*="sell" i], svg[data-icon="shopping-cart"], [data-testid*="sell" i]')
        });
    }
    return this.page.getByRole('button', { name: /edit member|edit details|^edit$/i })
      .or(this.page.locator('button[aria-label*="edit" i], [data-testid*="edit" i]'))
      .filter({
        hasNot: this.page.locator('[aria-label*="sell" i], svg[data-icon="shopping-cart"], [data-testid*="sell" i]')
      });
  }

  /**
   * Retrieve the more actions button (...) for a specific row.
   * Strictly excludes the Sell button.
   * @param {string | RegExp | number | import('@playwright/test').Locator} [identifier]
   */
  getMoreButtonForRow(identifier) {
    if (identifier !== undefined) {
      const row = typeof identifier === 'number'
        ? this.getRowByIndex(identifier)
        : (typeof identifier === 'object' && identifier.first ? identifier : this.getRowByText(identifier));
      return row.getByRole('button', { name: /more actions|more/i })
        .or(row.locator('button[aria-label="more"], button[aria-label*="more" i], button[aria-label*="action" i], [data-testid*="more" i]'))
        .or(row.locator('button:has(svg[data-testid*="More" i]), button:has(svg[data-icon*="ellipsis" i])'))
        .filter({
          hasNot: this.page.locator('[aria-label*="sell" i], svg[data-icon="shopping-cart"], [data-testid*="sell" i]')
        });
    }
    return this.page.locator('button[aria-label="more"], button[aria-label*="more" i], button[aria-label*="action" i]')
      .filter({
        hasNot: this.page.locator('[aria-label*="sell" i], svg[data-icon="shopping-cart"], [data-testid*="sell" i]')
      });
  }

  /**
   * Retrieve the Sell (shopping cart POS) button for a specific row or within the member table.
   * @param {string | RegExp | number | import('@playwright/test').Locator} [identifier]
   */
  getSellButtonForRow(identifier) {
    if (identifier !== undefined) {
      const row = typeof identifier === 'number'
        ? this.getRowByIndex(identifier)
        : (typeof identifier === 'object' && identifier.first ? identifier : this.getRowByText(identifier));
      return row.locator('button[aria-label="Sell"]')
        .or(row.getByRole('button', { name: /^sell$/i }));
    }
    return this.rowSellButton;
  }

  /**
   * Clicks the Sell icon on a target member row to open the New Sale POS dialog.
   * @param {string | RegExp | number | import('@playwright/test').Locator} identifier
   */
  async openSellDialogForRow(identifier) {
    await this.scrollTableRight();
    const sellBtn = this.getSellButtonForRow(identifier).first();
    await expect(sellBtn).toBeVisible({ timeout: 10000 });
    await sellBtn.scrollIntoViewIfNeeded().catch(() => {});
    await sellBtn.click({ timeout: 5000 });
    const saleDialog = this.page.getByRole('dialog').filter({ hasText: /new sale|order summary/i }).first();
    await expect(saleDialog).toBeVisible({ timeout: 10000 });
    return saleDialog;
  }

  /**
   * Select an assigned fitness client row by name or index.
   * @param {string | RegExp | number} identifier
   */
  async selectClient(identifier) {
    const row = typeof identifier === 'number'
      ? this.getRowByIndex(identifier)
      : this.getRowByText(identifier);
    await row.first().waitFor({ state: 'visible', timeout: 10000 });
    await row.first().click();
    await this.waitForAppReady();
    return row.first();
  }

  /**
   * Horizontally scrolls the data grid table rightwards to reveal trailing columns (such as Action column).
   */
  async scrollTableRight() {
    await this.page.evaluate(() => {
      const scrollers = document.querySelectorAll('.MuiDataGrid-virtualScroller, .MuiDataGrid-virtualScrollerContent, [role="grid"]');
      for (const el of scrollers) {
        if (el.scrollWidth > el.clientWidth) {
          el.scrollLeft = el.scrollWidth;
        }
      }
    });
    await this.page.waitForTimeout(500);
  }

  /**
   * Opens a member record by clicking the row matching identifier (name, code, or index).
   * @param {string | RegExp | number} identifier
   */
  async openMemberRecord(identifier) {
    const row = typeof identifier === 'number'
      ? this.getRowByIndex(identifier)
      : this.getRowByText(identifier);
    await row.first().waitFor({ state: 'visible', timeout: 10000 });
    await row.first().click();
    await this.waitForAppReady();
    return row.first();
  }

  /**
   * Opens the member profile drawer by clicking the member name in the table.
   * @param {string | RegExp | number | import('@playwright/test').Locator} [identifier=0]
   */
  async openMemberProfile(identifier = 0) {
    const row = typeof identifier === 'number'
      ? this.getRowByIndex(identifier)
      : (typeof identifier === 'object' && identifier.first ? identifier : this.getRowByText(identifier));
    await row.first().waitFor({ state: 'visible', timeout: 10000 });

    const memberNameEl = row.locator('.member-cell-name, p.member-cell-name, [data-field="member"]').first();
    if (await memberNameEl.isVisible({ timeout: 2000 }).catch(() => false)) {
      await memberNameEl.click();
    } else {
      await row.first().click();
    }

    await this.waitForAppReady();
    await expect(this.memberProfileDrawer.first().or(this.memberDetailsDrawer.first())).toBeVisible({ timeout: 10000 });
    return this.memberProfileDrawer.first();
  }

  /**
   * Horizontally scrolls the drawer's scrollable tab list so trailing tabs like "Trainings" are visible.
   */
  async scrollDrawerTabListRight() {
    const drawer = this.memberProfileDrawer.first();
    await expect(drawer).toBeVisible({ timeout: 10000 });
    await drawer.evaluate((dlg) => {
      const lists = dlg.querySelectorAll('[role="radiogroup"], [role="tablist"], .MuiTabs-scroller');
      for (const el of lists) {
        if (el.scrollWidth > el.clientWidth) {
          el.scrollLeft = el.scrollWidth;
        }
      }
    });
    const tab = this.trainingsTab.first();
    if (await tab.count()) {
      await tab.scrollIntoViewIfNeeded().catch(() => {});
    }
    await this.page.waitForTimeout(400);
  }

  /**
   * Scrolls the member drawer tab list and opens the Trainings (Assigned Training) tab.
   */
  async openTrainingsTab() {
    await this.scrollDrawerTabListRight();
    const tab = this.trainingsTab.first();
    await expect(tab).toBeVisible({ timeout: 10000 });
    await expect(tab).toBeEnabled({ timeout: 10000 });
    await tab.click({ timeout: 5000 });
    await this.waitForAppReady();
    await expect(this.getTrainingCategoryButton('Workouts')).toBeVisible({ timeout: 10000 });
  }

  /**
   * Opens the Session Plans tab inside the member profile drawer to verify purchased services.
   */
  async openSessionPlansTab() {
    const drawer = this.memberProfileDrawer.first();
    await expect(drawer).toBeVisible({ timeout: 10000 });
    const tab = this.sessionPlansTab.first();
    await tab.scrollIntoViewIfNeeded().catch(() => {});
    if (!(await tab.isVisible({ timeout: 1500 }).catch(() => false))) {
      await this.scrollDrawerTabListRight();
    }
    await expect(tab).toBeVisible({ timeout: 10000 });
    await expect(tab).toBeEnabled({ timeout: 10000 });
    await tab.click({ timeout: 5000 });
    await this.waitForAppReady();
  }

  /**
   * Returns the visible segmented control / filter chip button inside the Trainings tab.
   * Scoped to `:visible` because inactive category panels stay mounted in the DOM.
   * @param {'Workouts' | 'Yoga' | 'Cardio' | 'Diet'} category
   */
  getTrainingCategoryButton(category) {
    return this.memberProfileDrawer.first()
      .locator('button[role="radio"]:visible, button:visible, .MuiChip-root:visible')
      .filter({ hasText: new RegExp(`^${category}$`, 'i') })
      .first();
  }

  /**
   * Clicks a segmented control / filter chip ("Workouts", "Yoga", "Cardio", "Diet") inside Trainings.
   * @param {'Workouts' | 'Yoga' | 'Cardio' | 'Diet'} category
   */
  async selectTrainingCategory(category) {
    const segBtn = this.getTrainingCategoryButton(category);
    await expect(segBtn).toBeVisible({ timeout: 10000 });
    await segBtn.click({ timeout: 5000 });
    await expect(segBtn).toHaveAttribute('aria-checked', 'true', { timeout: 5000 }).catch(() => {});
    await this.page.waitForTimeout(500);
  }

  /**
   * Selects a training category, picks an available item card, clicks its Assign button,
   * confirms "Assign to <member>" in Step 2, and verifies the item appears under "Currently assigned".
   * If no available items remain in that category (e.g. small branches across repeated runs),
   * unassigns one currently assigned item first so assignment remains repeatable.
   *
   * @param {'Workouts' | 'Yoga' | 'Cardio' | 'Diet'} category
   * @returns {Promise<{ category: string, planName: string }>}
   */
  async assignFirstTrainingInCategory(category) {
    await this.selectTrainingCategory(category);
    const drawer = this.memberProfileDrawer.first();

    const unassignButtons = drawer.locator('button[aria-label^="Unassign "]:visible');
    let assignBtn = drawer.locator('button:visible:enabled').filter({ hasText: /^assign$/i }).first();
    let hasAvailable = await assignBtn.isVisible({ timeout: 2500 }).catch(() => false);

    if (!hasAvailable) {
      const preCleanupCount = await unassignButtons.count().catch(() => 0);
      const existingUnassign = drawer.locator('button[aria-label^="Unassign "]:visible:enabled').first();
      if (preCleanupCount > 0 && await existingUnassign.isVisible({ timeout: 2000 }).catch(() => false)) {
        await existingUnassign.click({ timeout: 5000 });
        await expect(unassignButtons).toHaveCount(preCleanupCount - 1, { timeout: 10000 });
        await this.waitForAppReady();
        assignBtn = drawer.locator('button:visible:enabled').filter({ hasText: /^assign$/i }).first();
      }
    }

    await expect(assignBtn, `Expected an enabled Assign button in "${category}"`).toBeVisible({ timeout: 10000 });
    const unassignBefore = await unassignButtons.count().catch(() => 0);

    const rawAriaLabel = (await assignBtn.getAttribute('aria-label')) || '';
    const planName = rawAriaLabel.replace(/^Assign\s+/i, '').trim();

    await assignBtn.scrollIntoViewIfNeeded().catch(() => {});
    await assignBtn.click({ timeout: 5000 });

    const stepDialog = this.assignStepDialog.last();
    await expect(stepDialog).toBeVisible({ timeout: 10000 });
    const confirmBtn = stepDialog.locator('button:visible').filter({ hasText: /^assign to /i }).first();
    await expect(confirmBtn).toBeEnabled({ timeout: 5000 });
    await confirmBtn.click({ timeout: 5000 });

    await expect(stepDialog).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();

    await expect(unassignButtons).toHaveCount(unassignBefore + 1, { timeout: 10000 });
    if (planName) {
      const unassignBtn = drawer.getByRole('button', { name: `Unassign ${planName}`, exact: true }).first();
      await expect(unassignBtn).toBeVisible({ timeout: 10000 });
    }

    return { category, planName };
  }

  /**
   * Clicks the Edit Member button in the right corner of the member profile drawer
   * and verifies the member edit dialogue box / form is displayed.
   */
  async clickEditMember() {
    const editBtn = this.editMemberButton.first();
    await expect(editBtn).toBeVisible({ timeout: 10000 });
    await editBtn.click();
    await this.waitForAppReady();

    // Verify member edit dialogue box or form input fields are displayed
    const editDialogOrInput = this.editMemberDialog.first()
      .or(this.inputName.first())
      .or(this.memberDetailsDrawer.locator('input[name="name"], input[name="phone"]').first());
    await expect(editDialogOrInput).toBeVisible({ timeout: 10000 });
  }

  /**
   * Clicks the Save Changes button.
   */
  async clickSaveChanges() {
    const saveBtn = this.saveChangesButton.first();
    await expect(saveBtn).toBeVisible({ timeout: 10000 });
    await saveBtn.click();
    await this.waitForAppReady();
  }

  /**
   * Updates the member's membership package and assigns personal trainer.
   * @param {{ planName: string, trainerName?: string }} options
   */
  async updateMembershipPackage({ planName, trainerName }) {
    if (await this.editPlanButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await this.editPlanButton.click();
    }
    if (planName) {
      await this.selectPlan(planName);
    }
    if (trainerName) {
      await this.assignTrainer(trainerName);
    }
    await this.savePlanChanges();
  }

  /**
   * Locates an option in a dropdown by text.
   * @param {string} text
   */
  getDropdownOption(text) {
    return this.page.getByRole('option', { name: new RegExp(text, 'i') });
  }

  /**
   * Selects a membership plan from the plan selector dropdown.
   * @param {string} planName
   */
  async selectPlan(planName) {
    if (await this.planSelect.isVisible({ timeout: 5000 }).catch(() => false)) {
      await this.planSelect.click();
      const planOption = this.getDropdownOption(planName);
      if (await planOption.isVisible({ timeout: 3000 }).catch(() => false)) {
        await planOption.click();
      } else {
        await this.planSelect.fill(planName);
        await this.page.keyboard.press('Enter');
      }
    }
  }

  /**
   * Assigns a personal trainer from the trainer selector dropdown.
   * @param {string} [trainerName]
   */
  async assignTrainer(trainerName) {
    if (await this.trainerSelect.isVisible({ timeout: 5000 }).catch(() => false)) {
      await this.trainerSelect.click();
      if (trainerName) {
        const trainerOption = this.getDropdownOption(trainerName);
        if (await trainerOption.isVisible({ timeout: 3000 }).catch(() => false)) {
          await trainerOption.click();
          return;
        }
      }
      const firstAvailableOption = this.page.getByRole('option').first();
      if (await firstAvailableOption.isVisible({ timeout: 3000 }).catch(() => false)) {
        await firstAvailableOption.click();
      } else if (trainerName) {
        await this.trainerSelect.fill(trainerName);
        await this.page.keyboard.press('Enter');
      }
    }
  }

  /**
   * Saves the member's plan changes.
   */
  async savePlanChanges() {
    if (await this.savePlanButton.isVisible({ timeout: 5000 }).catch(() => false)) {
      await this.savePlanButton.click();
    }
    await this.waitForAppReady();
  }

  /**
   * Retrieves the plan badge / name indicator for a member.
   * @param {string} planName
   */
  getPlanIndicator(planName) {
    return this.currentPlanBadge
      .or(this.memberDetailsDrawer.locator('[data-field="planName"], .plan-badge'))
      .or(this.getRowByText(planName))
      .or(this.page.getByText(planName));
  }

  /**
   * Retrieves activity log entries, optionally filtered by keyword.
   * @param {string} [filterText]
   */
  getActivityLogEntries(filterText) {
    if (filterText) {
      return this.activityLogEntries.filter({ hasText: new RegExp(filterText, 'i') });
    }
    return this.activityLogEntries;
  }

  /**
   * Navigates to the member activity log.
   */
  async viewActivityLog() {
    if (await this.activityLogTab.isVisible({ timeout: 5000 }).catch(() => false)) {
      await this.activityLogTab.click();
      await this.waitForAppReady();
    }
  }
}

module.exports = { MembersPage };

