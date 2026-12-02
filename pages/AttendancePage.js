// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for the ScoreFit Attendance page (/attendance).
 * Generated from authentic DOM element inspection using Playwright resilient locators.
 * Locator Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class AttendancePage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // ==========================================
    // 1. Primary Page Actions & Header Controls
    // ==========================================
    this.manualPunchButton = page.getByRole('button', { name: /manual punch/i })
      .or(page.locator('button[aria-label*="punch" i]'))
      .or(page.locator('button:has-text("Manual Punch")'));
    this.dateFilterButton = page.getByRole('button', { name: /filter attendance by date/i })
      .or(page.locator('button[aria-label="Filter attendance by date"]'));

    // ==========================================
    // 2. Search & Search Type Tabs
    // ==========================================
    this.searchInput = page.getByPlaceholder('Search attendance...')
      .or(page.getByRole('textbox', { name: /search attendance/i }));
    this.attendanceSearchTab = page.getByRole('tab', { name: /attendance/i, exact: false });
    this.globalSearchTab = page.getByRole('tab', { name: /global/i, exact: false });

    // ==========================================
    // 3. Category Filter Tabs / Radios
    // ==========================================
    this.allTab = page.getByRole('tab', { name: /^all/i })
      .or(page.getByRole('radio', { name: /^all/i }));
    this.membersTab = page.getByRole('tab', { name: /^members/i })
      .or(page.getByRole('radio', { name: /^members/i }));
    this.staffTab = page.getByRole('tab', { name: /^staff/i })
      .or(page.getByRole('radio', { name: /^staff/i }));

    // ==========================================
    // 4. DataGrid & Attendance Log Table
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"]');
    this.tableRows = page.locator('.MuiDataGrid-row');
    this.tableCells = page.locator('.MuiDataGrid-cell, [role="gridcell"]');

    // Column Headers
    this.colHeaderName = page.getByRole('columnheader', { name: /name/i });
    this.colHeaderType = page.getByRole('columnheader', { name: /type/i });
    this.colHeaderIn = page.getByRole('columnheader', { name: /^in$/i });
    this.colHeaderOut = page.getByRole('columnheader', { name: /^out$/i });
    this.colHeaderTotal = page.getByRole('columnheader', { name: /total/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderDailyTimeline = page.getByRole('columnheader', { name: /daily timeline/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });

    // Row-level Check-out Controls & Confirmation / Alert Dialog
    this.confirmCheckOutDialog = page.getByRole('dialog', { name: /check out/i })
      .or(page.getByRole('alertdialog', { name: /check out/i }))
      .or(page.locator('.MuiDialog-root, [role="dialog"], [role="alertdialog"]').filter({ hasText: /check out/i }));
    this.confirmCheckOutButton = this.confirmCheckOutDialog.getByRole('button', { name: /^check out$/i })
      .or(this.confirmCheckOutDialog.getByRole('button', { name: /check-?out/i }));

    // ==========================================
    // 5. Pagination Controls
    // ==========================================
    this.prevPageButton = page.getByRole('button', { name: /go to previous page/i });
    this.nextPageButton = page.getByRole('button', { name: /go to next page/i });
    this.rowsPerPageSelect = page.getByRole('combobox', { name: /rows per page/i })
      .or(page.locator('.MuiTablePagination-select'));

    // ==========================================
    // 6. Manual Punch Modal Elements
    // ==========================================
    // Filter specifically by accessible name "Manual punch" (strictly 1 element)
    this.manualPunchDialog = page.getByRole('dialog', { name: /manual punch/i });
    this.dialogTitle = this.manualPunchDialog.getByRole('heading', { name: /manual punch/i });

    // Target Selection (Member vs Staff vs All Members)
    this.targetMemberBtn = this.manualPunchDialog.getByRole('button', { name: /^member$/i })
      .or(this.manualPunchDialog.getByRole('tab', { name: /^member$/i }))
      .or(this.manualPunchDialog.getByLabel('Member'));
    this.targetStaffBtn = this.manualPunchDialog.getByRole('button', { name: /^staff$/i })
      .or(this.manualPunchDialog.getByRole('tab', { name: /^staff$/i }))
      .or(this.manualPunchDialog.getByLabel('Staff'));
    this.targetAllMembersBtn = this.manualPunchDialog.getByRole('button', { name: /all members|all/i })
      .or(this.manualPunchDialog.getByRole('checkbox', { name: /all member/i }))
      .or(this.manualPunchDialog.getByLabel(/all member/i))
      .or(this.manualPunchDialog.locator('label:has-text("All Member"), label:has-text("All members")'));

    // Punch Type Controls (Check-in vs Check-out)
    this.checkInOption = this.manualPunchDialog.getByRole('radio', { name: /check-?in/i })
      .or(this.manualPunchDialog.getByRole('checkbox', { name: /check-?in/i }))
      .or(this.manualPunchDialog.getByLabel(/check-?in/i))
      .or(this.manualPunchDialog.locator('label:has-text("Check-in"), label:has-text("Check In"), [value="CHECK_IN"], [data-testid*="check-in" i]'));

    this.checkOutOption = this.manualPunchDialog.getByRole('radio', { name: /check-?out/i })
      .or(this.manualPunchDialog.getByRole('checkbox', { name: /check-?out/i }))
      .or(this.manualPunchDialog.getByLabel(/check-?out/i))
      .or(this.manualPunchDialog.locator('label:has-text("Check-out"), label:has-text("Check Out"), [value="CHECK_OUT"], [data-testid*="check-out" i]'));

    // Person Combobox & Open / Clear Controls
    this.personCombobox = this.manualPunchDialog.getByRole('combobox', { name: /select person/i })
      .or(this.manualPunchDialog.getByPlaceholder(/search by name or phone/i))
      .or(this.manualPunchDialog.getByLabel(/select person/i))
      .or(this.manualPunchDialog.locator('input[placeholder*="Select person" i]'));
    this.personOpenButton = this.manualPunchDialog.getByRole('button', { name: /open/i });
    this.personClearButton = this.manualPunchDialog.getByRole('button', { name: /clear/i });
    this.personListbox = page.locator('.MuiAutocomplete-listbox, ul[role="listbox"]');
    this.personOptions = page.getByRole('option').or(page.locator('.MuiAutocomplete-option, [role="option"]'));

    // Dynamic Punch Count Indicator Texts ("This will count as check-in." / "This will count as check-out.")
    this.countAsCheckInText = this.manualPunchDialog.getByText('This will count as check-in.', { exact: false })
      .or(this.manualPunchDialog.locator('*:has-text("This will count as check-in.")'));
    this.countAsCheckOutText = this.manualPunchDialog.getByText('This will count as check-out.', { exact: false })
      .or(this.manualPunchDialog.locator('*:has-text("This will count as check-out.")'));

    // Status Badges & Attendance Indicator
    this.memberStatusBadge = this.manualPunchDialog.locator('.MuiChip-root, [class*="status" i], [class*="badge" i], [data-testid*="status" i]');

    // When (Date & Time input)
    this.inputWhen = this.manualPunchDialog.getByRole('textbox', { name: /when/i })
      .or(this.manualPunchDialog.getByPlaceholder('DD/MM/YYYY hh:mm'))
      .or(this.manualPunchDialog.locator('input[name="punchedAt"], input[name="when"]'));

    // Notes input
    this.inputNotes = this.manualPunchDialog.getByRole('textbox', { name: /notes/i })
      .or(this.manualPunchDialog.getByPlaceholder(/optional/i))
      .or(this.manualPunchDialog.locator('input[name="notes"], textarea[name="notes"]'));

    // Dialog Action Buttons
    this.savePunchButton = this.manualPunchDialog.getByRole('button', { name: /^save$/i })
      .or(this.manualPunchDialog.locator('button[type="submit"]:has-text("Save")'))
      .or(this.manualPunchDialog.locator('.MuiDialogActions-root button:has-text("Save")'));
    this.cancelPunchButton = this.manualPunchDialog.getByRole('button', { name: /^cancel$/i });
    this.closeDialogButton = this.manualPunchDialog.getByRole('button', { name: /^close$/i });
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates to the Attendance page and dismisses any post-login modal if present.
   */
  async goto() {
    await this.navigate('/attendance');
    await this.dismissBannerIfPresent();
  }

  /**
   * Clears any active search query in the attendance search box.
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
   * Search attendance logs by member/staff name or query.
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
   * Switch category filter tab (all, members, staff).
   * @param {'all' | 'members' | 'staff'} category
   */
  async selectCategoryTab(category) {
    switch (category.toLowerCase()) {
      case 'members':
        await this.membersTab.click();
        break;
      case 'staff':
        await this.staffTab.click();
        break;
      case 'all':
      default:
        await this.allTab.click();
        break;
    }
    await this.waitForAppReady();
  }

  /**
   * Opens the Manual Punch modal.
   */
  async openManualPunchModal() {
    await expect(this.manualPunchButton.first()).toBeVisible({ timeout: 15000 });
    await this.manualPunchButton.first().click();
    await expect(this.manualPunchDialog.first()).toBeVisible({ timeout: 10000 });
  }

  /**
   * Check or toggle the Check-in option in the manual punch modal.
   */
  async checkCheckIn() {
    if (await this.checkInOption.first().isVisible({ timeout: 3000 }).catch(() => false)) {
      const isChecked = await this.checkInOption.first().isChecked().catch(() => false);
      if (!isChecked) {
        await this.checkInOption.first().click();
      }
    }
  }

  /**
   * Select target category/scope (Member, Staff, or All Member).
   * @param {'member' | 'staff' | 'all'} [targetType='member']
   */
  async selectTarget(targetType = 'member') {
    if (targetType === 'staff') {
      if (await this.targetStaffBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.targetStaffBtn.first().click();
      }
    } else if (targetType === 'all') {
      if (await this.targetAllMembersBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.targetAllMembersBtn.first().click();
      } else if (await this.targetMemberBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.targetMemberBtn.first().click();
      }
    } else {
      if (await this.targetMemberBtn.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.targetMemberBtn.first().click();
      }
    }
  }

  /**
   * Click Save in the Manual Punch modal and wait for completion.
   */
  async savePunch() {
    await expect(this.savePunchButton.first()).toBeVisible({ timeout: 5000 });
    await this.savePunchButton.first().click();
    await this.waitForAppReady();
  }

  /**
   * Performs a manual attendance punch for a member or staff.
   * @param {Object} punchData
   * @param {'member' | 'staff' | 'all'} [punchData.targetType='member']
   * @param {string} [punchData.personNameOrPhone]
   * @param {boolean} [punchData.checkIn=true]
   * @param {string} [punchData.when]
   * @param {string} [punchData.notes]
   */
  async recordManualPunch(punchData = {}) {
    await this.openManualPunchModal();

    await this.selectTarget(punchData.targetType || 'member');

    if (punchData.personNameOrPhone) {
      if (await this.personCombobox.first().isVisible({ timeout: 3000 }).catch(() => false)) {
        await this.personCombobox.first().click();
        await this.personCombobox.first().fill(punchData.personNameOrPhone);
        const option = this.page.getByRole('option', { name: new RegExp(punchData.personNameOrPhone, 'i') }).first();
        if (await option.isVisible({ timeout: 4000 }).catch(() => false)) {
          await option.click();
        }
      }
    }

    if (punchData.checkIn !== false) {
      await this.checkCheckIn();
    }

    if (punchData.when) {
      if (await this.inputWhen.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.inputWhen.first().fill(punchData.when);
      }
    }

    if (punchData.notes) {
      if (await this.inputNotes.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.inputNotes.first().fill(punchData.notes);
      }
    }

    await this.savePunch();
  }

  /**
   * Finds a candidate person (Member or Staff) whose status shows "This will count as check-in."
   * inside Manual Punch and saves the check-in punch. If all inspected candidates are already
   * checked in, checks out candidate 0 first and then punches them in so the check-in flow stays repeatable.
   *
   * @param {'member' | 'staff'} targetType
   * @returns {Promise<string>} Checked-in person's display name
   */
  async checkInAvailablePerson(targetType = 'member') {
    await this.openManualPunchModal();
    await this.selectTarget(targetType);
    await this.page.waitForTimeout(400);

    await this.openPersonDropdown();
    const totalOptions = await this.personOptions.count().catch(() => 0);
    expect(totalOptions, `Expected at least 1 ${targetType} option in Manual Punch`).toBeGreaterThan(0);

    const maxAttempts = Math.min(totalOptions, 10);
    let selectedName = '';
    let foundCheckIn = false;

    for (let idx = 0; idx < maxAttempts; idx++) {
      if (idx === 0) {
        const opt = this.personOptions.nth(0);
        await opt.scrollIntoViewIfNeeded().catch(() => {});
        await opt.click();
      } else {
        await this.selectOtherMember(idx);
      }

      await this.page.waitForTimeout(600);
      selectedName = ((await this.personCombobox.first().inputValue().catch(() => '')) || '').trim();

      if (await this.isCountAsCheckInShown()) {
        foundCheckIn = true;
        break;
      }
    }

    if (!foundCheckIn) {
      // Everyone tested is currently IN; check out option 0 first so they can check back in cleanly
      await this.selectOtherMember(0);
      await this.page.waitForTimeout(600);
      selectedName = ((await this.personCombobox.first().inputValue().catch(() => '')) || '').trim();
      await this.savePunch();
      await expect(this.manualPunchDialog.first()).toBeHidden({ timeout: 15000 });

      await this.openManualPunchModal();
      await this.selectTarget(targetType);
      await this.selectPersonByIndex(0);
      await this.page.waitForTimeout(600);
      selectedName = ((await this.personCombobox.first().inputValue().catch(() => '')) || '').trim();
    }

    await expect(this.countAsCheckInText.first()).toBeVisible({ timeout: 5000 });
    await this.savePunch();
    await expect(this.manualPunchDialog.first()).toBeHidden({ timeout: 15000 });
    await this.page.waitForTimeout(800);

    return selectedName;
  }

  /**
   * Open member/person combobox options list and wait for items.
   * @returns {Promise<import('@playwright/test').Locator>}
   */
  async openPersonDropdown() {
    if (await this.personOpenButton.first().isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.personOpenButton.first().click();
    } else {
      await this.personCombobox.first().click();
    }

    const optionsVisible = await this.personOptions.first().isVisible({ timeout: 2000 }).catch(() => false);
    if (!optionsVisible) {
      await this.personCombobox.first().click();
      await this.page.keyboard.press('ArrowDown');
      const arrowOptionsVisible = await this.personOptions.first().isVisible({ timeout: 2000 }).catch(() => false);
      if (!arrowOptionsVisible) {
        await this.personCombobox.first().fill('a');
        await this.personOptions.first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
      }
    }
    return this.personOptions;
  }

  /**
   * Scroll down the member options listbox to load all members in virtualized views.
   */
  async scrollDownPersonList() {
    await this.openPersonDropdown();
    if (await this.personListbox.first().isVisible({ timeout: 2000 }).catch(() => false)) {
      await this.personListbox.first().evaluate((el) => {
        el.scrollTop = el.scrollHeight;
      });
      await this.page.waitForTimeout(300);
    }
  }

  /**
   * Search member by name or query in person combobox.
   * @param {string} query
   */
  async searchPerson(query) {
    await this.personCombobox.first().click();
    await this.personCombobox.first().fill(query);
    await this.personOptions.first().waitFor({ state: 'visible', timeout: 3000 }).catch(() => {});
  }

  /**
   * Get all visible member option labels from the open combobox.
   * @returns {Promise<string[]>}
   */
  async getMemberOptions() {
    await this.openPersonDropdown();
    return await this.personOptions.allInnerTexts();
  }

  /**
   * Select a person option from the open dropdown by zero-based index, ensuring the option is scrolled into view.
   * @param {number} [index=0]
   */
  async selectPersonByIndex(index = 0) {
    await this.openPersonDropdown();
    const count = await this.personOptions.count();
    if (count > 0) {
      const targetIndex = index < count ? index : count - 1;
      const option = this.personOptions.nth(targetIndex);
      await option.scrollIntoViewIfNeeded().catch(() => {});
      await option.click();
    }
  }

  /**
   * Closes the manual punch dialog cleanly using Cancel or Close button.
   */
  async closeManualPunchModal() {
    if (await this.cancelPunchButton.isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.cancelPunchButton.click();
    } else if (await this.closeDialogButton.isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.closeDialogButton.click();
    }
    await this.manualPunchDialog.waitFor({ state: 'hidden', timeout: 5000 }).catch(() => {});
  }

  /**
   * Check if "This will count as check-in." is shown in the dialog.
   * @returns {Promise<boolean>}
   */
  async isCountAsCheckInShown() {
    return await this.countAsCheckInText.first().isVisible({ timeout: 2000 }).catch(() => false);
  }

  /**
   * Check if "This will count as check-out." is shown in the dialog.
   * @returns {Promise<boolean>}
   */
  async isCountAsCheckOutShown() {
    return await this.countAsCheckOutText.first().isVisible({ timeout: 2000 }).catch(() => false);
  }

  /**
   * Check if the currently selected member shows "This will count as check-out." or "Checked out" in the dialog.
   * @returns {Promise<boolean>}
   */
  async isCheckedOutShown() {
    // 1. Check exact dynamic text: "This will count as check-out."
    const isCountOut = await this.isCountAsCheckOutShown();
    if (isCountOut) return true;

    // 2. Check in status chip or general dialog text
    const chipHasCheckedOut = await this.manualPunchDialog.locator('.MuiChip-root, [class*="status" i]')
      .filter({ hasText: /checked out/i })
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false);

    if (chipHasCheckedOut) return true;

    const dialogHasCheckedOut = await this.manualPunchDialog
      .getByText(/checked out/i)
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false);

    return dialogHasCheckedOut;
  }

  /**
   * Check if the currently selected member has already checked in or shows "This will count as check-out."
   * @returns {Promise<boolean>}
   */
  async isAlreadyCheckedIn() {
    const isCountOut = await this.isCountAsCheckOutShown();
    if (isCountOut) return true;

    const chipHasCheckedIn = await this.manualPunchDialog.locator('.MuiChip-root, [class*="status" i]')
      .filter({ hasText: /already checked in|checked in/i })
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false);

    if (chipHasCheckedIn) return true;

    const dialogHasCheckedIn = await this.manualPunchDialog
      .getByText(/already checked in|currently checked in/i)
      .first()
      .isVisible({ timeout: 1500 })
      .catch(() => false);

    return dialogHasCheckedIn;
  }

  /**
   * Selects another member from the dropdown options.
   * @param {number} nextIndex
   */
  async selectOtherMember(nextIndex = 1) {
    if (await this.personClearButton.first().isVisible({ timeout: 1500 }).catch(() => false)) {
      await this.personClearButton.first().click();
      await this.page.waitForTimeout(300);
    }
    await this.selectPersonByIndex(nextIndex);
  }

  /**
   * Attends all members through manual punch:
   * Discovers available members, checks check-in eligibility ("This will count as check-in."),
   * and saves attendance check-in for each member.
   */
  async attendAllMembers() {
    await this.openManualPunchModal();
    await this.selectTarget('member');

    const memberNames = await this.getMemberOptions();
    const count = memberNames.length > 0 ? memberNames.length : 1;
    await this.closeManualPunchModal();

    for (let i = 0; i < count; i++) {
      await this.openManualPunchModal();
      await this.selectTarget('member');
      await this.selectPersonByIndex(i);

      const isCheckedOut = await this.isCountAsCheckOutShown();
      if (isCheckedOut) {
        // If checked out is shown, member has already checked in today; move to other member
        await this.closeManualPunchModal();
      } else {
        await this.checkCheckIn();
        await this.savePunch();
      }
    }
  }

  /**
   * Retrieve a row from the attendance grid by zero-based index.
   * @param {number} index
   */
  getRowByIndex(index) {
    return this.tableRows.nth(index);
  }

  /**
   * Retrieve a row matching a person's name text.
   * @param {string | RegExp} name
   */
  getRowByName(name) {
    return this.tableRows.filter({ hasText: name });
  }

  /**
   * Retrieve the status cell ([data-field="status"]) for a specific row.
   * @param {import('@playwright/test').Locator} row
   */
  getStatusCellForRow(row) {
    return row.locator('[data-field="status"]');
  }

  /**
   * Horizontally scrolls the attendance table rightwards so the Status and Actions (Check-out) columns are in view.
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
    await this.page.waitForTimeout(400);
  }

  /**
   * Filter table by Members category.
   */
  async filterByMembers() {
    await expect(this.membersTab.first()).toBeVisible({ timeout: 10000 });
    await this.membersTab.first().click();
    await this.waitForAppReady();
    await this.page.waitForTimeout(500);
  }

  /**
   * Filter table by Staff category.
   */
  async filterByStaff() {
    await expect(this.staffTab.first()).toBeVisible({ timeout: 10000 });
    await this.staffTab.first().click();
    await this.waitForAppReady();
    await this.page.waitForTimeout(500);
  }

  /**
   * Get the check-out action button for a specific row (in Status or Actions column).
   * @param {import('@playwright/test').Locator} row
   */
  getCheckOutButtonForRow(row) {
    return row.getByRole('button', { name: /^check-?out$/i })
      .or(row.locator('button[aria-label="Check-out"]'))
      .or(row.locator('[data-field="status"] button, [data-field="actions"] button[aria-label*="check" i]'))
      .or(row.locator('button[aria-label*="check-?out" i], button[title*="check" i]'));
  }

  /**
   * Check out a member or staff given their table row.
   * Scrolls horizontally to reveal the Status / Actions Check-out button cleanly.
   * @param {import('@playwright/test').Locator} row
   */
  async checkOutMember(row) {
    await this.scrollTableRight();
    const checkOutBtn = this.getCheckOutButtonForRow(row).first();
    await expect(checkOutBtn).toBeVisible({ timeout: 5000 });
    await checkOutBtn.scrollIntoViewIfNeeded().catch(() => {});
    await checkOutBtn.click();

    // Confirm popup
    await expect(this.confirmCheckOutDialog.first()).toBeVisible({ timeout: 5000 });
    await expect(this.confirmCheckOutButton.first()).toBeVisible({ timeout: 5000 });
    await this.confirmCheckOutButton.first().click();
    await expect(this.confirmCheckOutDialog.first()).toBeHidden({ timeout: 10000 });
    await this.waitForAppReady();
  }

  /**
   * Checks out all currently checked-in members visible on the table.
   */
  async checkOutAllMembers() {
    await this.filterByMembers();

    while (true) {
      const checkedInRow = this.tableRows.filter({
        has: this.page.locator('[data-field="status"], .MuiDataGrid-cell').filter({ hasText: /^in$/i })
      }).first();

      const hasCheckedIn = await checkedInRow.isVisible({ timeout: 2000 }).catch(() => false);
      if (!hasCheckedIn) {
        // Alternatively check if any check-out button is visible
        const checkOutBtn = this.dataGrid.getByRole('button', { name: /check-?out/i })
          .or(this.dataGrid.locator('button[aria-label*="check-?out" i], [data-field="status"] button'))
          .first();

        if (await checkOutBtn.isVisible({ timeout: 2000 }).catch(() => false)) {
          await checkOutBtn.click();
          if (await this.confirmCheckOutDialog.first().isVisible({ timeout: 3000 }).catch(() => false)) {
            await this.confirmCheckOutButton.first().click();
            await expect(this.confirmCheckOutDialog.first()).toBeHidden({ timeout: 10000 });
          }
          await this.waitForAppReady();
          continue;
        }
        break;
      }

      await this.checkOutMember(checkedInRow);
      await this.page.waitForTimeout(500);
    }
  }
}

module.exports = { AttendancePage };
