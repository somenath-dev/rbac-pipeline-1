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
      .or(page.locator('button[aria-label="Manual punch"]'));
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
    // 3. Category Filter Tabs
    // ==========================================
    this.allTab = page.getByRole('tab', { name: /^all/i });
    this.membersTab = page.getByRole('tab', { name: /^members/i });
    this.staffTab = page.getByRole('tab', { name: /^staff/i });

    // ==========================================
    // 4. DataGrid & Attendance Log Table
    // ==========================================
    this.dataGrid = page.locator('.MuiDataGrid-root, [role="grid"]');
    this.tableRows = page.locator('.MuiDataGrid-row, [role="row"]');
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
    this.manualPunchDialog = page.getByRole('dialog');
    this.dialogTitle = page.getByRole('heading', { name: /manual punch/i });

    // Target Selection (Member vs Staff)
    this.targetMemberBtn = page.getByRole('button', { name: /^member$/i })
      .or(page.getByLabel('Member'));
    this.targetStaffBtn = page.getByRole('button', { name: /^staff$/i })
      .or(page.getByLabel('Staff'));

    // Person Combobox / Search
    this.personCombobox = page.getByRole('combobox', { name: /select person/i })
      .or(page.getByPlaceholder('Search by name or phone'));

    // When (Date & Time input)
    this.inputWhen = page.getByPlaceholder('DD/MM/YYYY hh:mm')
      .or(page.getByRole('textbox', { name: /when/i }));

    // Notes input
    this.inputNotes = page.getByPlaceholder('Optional')
      .or(page.getByRole('textbox', { name: /notes/i }));

    // Dialog Action Buttons
    this.savePunchButton = page.getByRole('button', { name: /save/i });
    this.cancelPunchButton = page.getByRole('button', { name: /cancel/i });
    this.closeDialogButton = page.getByRole('button', { name: /close/i });
  }

  // ==========================================
  // Operational Helper Methods
  // ==========================================

  /**
   * Navigates to the Attendance page.
   */
  async goto() {
    await this.navigate('/attendance');
  }

  /**
   * Search attendance logs by member/staff name or query.
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.fill(query);
    await this.page.keyboard.press('Enter');
    await this.waitForAppReady();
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
    await this.manualPunchButton.click();
    await expect(this.manualPunchDialog).toBeVisible({ timeout: 10000 });
  }

  /**
   * Performs a manual attendance punch for a member or staff.
   * @param {Object} punchData
   * @param {'member' | 'staff'} [punchData.targetType='member']
   * @param {string} punchData.personNameOrPhone
   * @param {string} [punchData.when]
   * @param {string} [punchData.notes]
   */
  async recordManualPunch(punchData) {
    await this.openManualPunchModal();

    if (punchData.targetType === 'staff') {
      await this.targetStaffBtn.click();
    } else {
      await this.targetMemberBtn.click();
    }

    if (punchData.personNameOrPhone) {
      await this.personCombobox.click();
      await this.personCombobox.fill(punchData.personNameOrPhone);
      // Select the first matching suggestion item
      const option = this.page.getByRole('option', { name: new RegExp(punchData.personNameOrPhone, 'i') }).first();
      if (await option.isVisible({ timeout: 4000 }).catch(() => false)) {
        await option.click();
      }
    }

    if (punchData.when) {
      await this.inputWhen.fill(punchData.when);
    }

    if (punchData.notes) {
      await this.inputNotes.fill(punchData.notes);
    }

    await this.savePunchButton.click();
    await this.waitForAppReady();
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
}

module.exports = { AttendancePage };

