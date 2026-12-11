// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Escapes special regular expression characters in a literal string.
 * @param {string} value
 * @returns {string}
 */
function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Page Object Model for ScoreFit Staff Management page (/staff).
 * Built from live DOM accessibility tree and authentic elements.
 * Priority: getByRole > getByTestId > getByLabel > getByPlaceholder.
 */
class StaffPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.url = '/staff';

    // ==========================================
    // 1. Primary Header Actions & Navigation
    // ==========================================
    this.heading = page.locator('h1, h2, h3, [role="tab"], p')
      .filter({ hasText: /staff/i }).first();
    this.staffRolesCard = page.getByRole('radio', { name: /staff roles/i });
    this.addStaffButton = page.getByRole('button', { name: /add staff|invite staff|new staff/i })
      .or(page.locator('button:has-text("Add Staff"), button:has-text("Invite")'));
    this.inviteStaffButton = this.addStaffButton;
    this.searchInput = page.getByPlaceholder(/search staff/i)
      .or(page.getByRole('textbox', { name: /search staff/i }));

    // Status filter radio buttons
    this.allStatusRadio = page.getByRole('radio', { name: /^all/i });
    this.activeStatusRadio = page.getByRole('radio', { name: /^active/i });
    this.inactiveStatusRadio = page.getByRole('radio', { name: /^inactive/i });

    // ==========================================
    // 2. DataGrid & Table Elements
    // Use single robust selector to avoid strict mode violations
    // ==========================================
    this.dataGrid = page.getByRole('grid');
    this.tableRows = page.locator('.MuiDataGrid-row');
    this.dataRows = this.tableRows;
    this.tableCells = page.locator('.MuiDataGrid-cell');

    // Column Headers
    this.colHeaderStaff = page.getByRole('columnheader', { name: /staff/i });
    this.colHeaderRole = page.getByRole('columnheader', { name: /role/i });
    this.colHeaderLogin = page.getByRole('columnheader', { name: /login/i });
    this.colHeaderStatus = page.getByRole('columnheader', { name: /status/i });
    this.colHeaderActions = page.getByRole('columnheader', { name: /actions/i });
    this.editButtons = this.dataRows.locator('button[aria-label="Edit"]');
    this.moreButtons = this.dataRows.locator('button[aria-label="more"]');
    this.deleteButtons = this.dataRows.locator('button[aria-label="Delete"]');

    // ==========================================
    // 3. Staff Form (Add / Edit Modal or Drawer)
    // ==========================================
    this.staffDialog = page.getByRole('dialog')
      .filter({ hasText: /create staff|edit staff|staff details/i }).first();

    this.inputName = this.staffDialog.locator('input[name="name"]')
      .or(this.staffDialog.getByLabel(/^name$/i));
    this.inputPhone = this.staffDialog.locator('input[name="phone"]')
      .or(this.staffDialog.getByLabel(/phone/i));
    this.inputEmail = this.staffDialog.locator('input[name="email"]')
      .or(this.staffDialog.getByLabel(/email/i));
    this.roleDropdown = this.staffDialog.locator('.MuiFormControl-root').filter({ hasText: /role/i })
      .locator('[role="combobox"]').first();
    this.activeCheckbox = this.staffDialog.locator('label').filter({ hasText: /^active$/i })
      .locator('input[type="checkbox"]').first();
    this.inviteCheckbox = this.staffDialog.getByLabel(/send a login invite/i).first();

    this.saveButton = this.staffDialog.getByRole('button', { name: /^(save|update|confirm|create staff|invite)$/i })
      .or(this.staffDialog.locator('button[type="submit"]')).first();
    this.cancelButton = this.staffDialog.getByRole('button', { name: /cancel|close/i }).first();

    // ==========================================
    // 4. Action Popover Menu & Delete Confirmation Dialog
    // ==========================================
    this.popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
    this.menuItemEdit = this.popoverMenu.getByRole('menuitem', { name: /^edit$/i });
    this.menuItemDelete = this.popoverMenu.getByRole('menuitem', { name: /delete staff|delete|remove/i });

    this.deleteConfirmDialog = page.getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .filter({ hasText: /delete staff|remove|confirm|permanently/i }).first();
    this.confirmDeleteButton = this.deleteConfirmDialog.getByRole('button', { name: /^(delete|confirm|yes|remove)$/i })
      .filter({ hasNotText: /cancel/i }).first();
    this.cancelDeleteButton = this.deleteConfirmDialog.getByRole('button', { name: /cancel/i }).first();

    // ==========================================
    // 5. Notifications & Feedback
    // ==========================================
    this.successToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
      .filter({ hasText: /created|saved|updated|deleted|success|dispatched/i });

    // ==========================================
    // 6. Staff Leaves Module (/staff/leaves)
    // ==========================================
    this.leavesUrl = '/staff/leaves';

    // Workspace Switcher & Sub-Tabs
    this.staffWorkspaceCard = page.getByTestId('staff-view-staff')
      .or(page.getByRole('radio', { name: /^staff\b/i }));
    this.leavesWorkspaceCard = page.getByTestId('staff-view-leaves')
      .or(page.getByRole('radio', { name: /^leaves\b/i }));
    this.leavesPageContainer = page.getByTestId('leaves-page');

    this.leavesOverviewTab = page.getByTestId('leaves-view-overview')
      .or(page.getByRole('radio', { name: /^overview/i }));
    this.leavesRequestsTab = page.getByTestId('leaves-view-requests')
      .or(page.getByRole('radio', { name: /^requests/i }));
    this.leavesCalendarTab = page.getByTestId('leaves-view-calendar')
      .or(page.getByRole('radio', { name: /^calendar/i }));
    this.leavesBalancesTab = page.getByTestId('leaves-view-balances')
      .or(page.getByRole('radio', { name: /^balances/i }));
    this.leavesTypesTab = page.getByTestId('leaves-view-types')
      .or(page.getByRole('radio', { name: /^leave types/i }));
    this.myLeavesTab = page.getByTestId('leaves-view-mine')
      .or(page.getByRole('radio', { name: /^my leaves/i }));

    // Primary Leave Actions
    this.addLeaveForStaffButton = page.getByTestId('leave-add-for-staff')
      .or(page.getByRole('button', { name: /add leave for staff/i }));
    this.applyLeaveButton = page.getByTestId('leave-apply')
      .or(page.getByRole('button', { name: /apply for leave/i }));

    // Apply for Leave Dialog
    this.applyLeaveDialog = page.getByRole('dialog')
      .filter({ has: page.getByTestId('apply-leave-form') })
      .or(page.getByRole('dialog').filter({ hasText: /apply for leave/i }))
      .last();
    this.applyLeaveForm = this.applyLeaveDialog.getByTestId('apply-leave-form');
    this.leaveTypeDropdown = this.applyLeaveDialog.locator('[role="combobox"]').first();
    this.leaveTypeNativeInput = this.applyLeaveDialog.getByTestId('apply-leave-type')
      .or(this.applyLeaveDialog.locator('input[name="typeId"]'));
    this.leaveFromDateInput = this.applyLeaveDialog.locator('input[name="startDate"]');
    this.leaveToDateInput = this.applyLeaveDialog.locator('input[name="endDate"]');
    this.leaveHalfDaySwitch = this.applyLeaveDialog.getByRole('switch')
      .or(this.applyLeaveDialog.locator('label').filter({ hasText: /half day/i }).locator('input[type="checkbox"]'));
    this.leaveReasonInput = this.applyLeaveDialog.locator('textarea[name="reason"]')
      .or(this.applyLeaveDialog.getByLabel(/reason/i));
    this.applyLeaveSummary = this.applyLeaveDialog.getByTestId('apply-leave-summary');
    this.sendLeaveRequestButton = this.applyLeaveDialog.getByTestId('apply-leave-submit')
      .or(this.applyLeaveDialog.getByRole('button', { name: /send request/i }));
    this.cancelApplyLeaveButton = this.applyLeaveDialog.getByRole('button', { name: /^cancel$/i });

    // Requests Table, My Leaves Cards & Withdraw Confirmation
    this.requestsPendingFilter = page.getByRole('button', { name: /^pending/i })
      .or(page.getByRole('radio', { name: /^pending/i }));
    this.leaveRequestRows = page.locator('tr[data-testid^="leave-row-"]');
    this.myLeaveCards = page.locator('[data-testid^="my-leave-"]');
    this.withdrawConfirmDialog = page.getByRole('dialog')
      .filter({ hasText: /withdraw request/i }).last();
    this.confirmWithdrawButton = this.withdrawConfirmDialog.getByRole('button', { name: /^withdraw$/i }).first();

    this.leaveToast = page.locator('[role="alert"], .MuiAlert-root, .MuiSnackbar-root, .notistack-MuiContent')
      .filter({ hasText: /leave requested|request withdrawn|approved|rejected/i });
    this.unauthorizedHeading = page.getByRole('heading', { name: /you don[’']t have access to this page/i });
  }

  // ==========================================
  // Dynamic Row & Element Getters
  // ==========================================

  /**
   * Get row by staff name or phone text
   * @param {string | RegExp} identifier
   */
  getRow(identifier) {
    if (typeof identifier === 'object' && identifier !== null && !(identifier instanceof RegExp) && identifier.first) {
      return identifier;
    }
    const regex = identifier instanceof RegExp
      ? identifier
      : new RegExp(String(identifier).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    return this.dataRows.filter({ hasText: regex });
  }

  /**
   * Get the ROLE cell (column index 1) for a specific staff row
   * @param {import('@playwright/test').Locator | string | RegExp} targetRowOrIdentifier
   */
  getRoleCellForRow(targetRowOrIdentifier) {
    const row = typeof targetRowOrIdentifier === 'string' || targetRowOrIdentifier instanceof RegExp
      ? this.getRow(targetRowOrIdentifier).first()
      : targetRowOrIdentifier;
    return row.locator('.MuiDataGrid-cell, [role="gridcell"]').nth(1);
  }

  /**
   * Get Edit action button/menuitem for a specific row
   * @param {import('@playwright/test').Locator | string | RegExp} targetRowOrIdentifier
   */
  getEditButtonForRow(targetRowOrIdentifier) {
    const row = typeof targetRowOrIdentifier === 'string' || targetRowOrIdentifier instanceof RegExp
      ? this.getRow(targetRowOrIdentifier).first()
      : targetRowOrIdentifier;
    return row.getByRole('menuitem', { name: /^edit$/i })
      .or(row.getByRole('button', { name: /^edit$/i }))
      .or(row.locator('button[aria-label*="edit" i], [data-testid*="edit"]'))
      .or(row.locator('svg[data-testid*="Edit"], svg[data-icon="edit"]').locator('..'));
  }

  /**
   * Get 'more' action button/menuitem for a specific row
   * @param {import('@playwright/test').Locator | string | RegExp} targetRowOrIdentifier
   */
  getMoreButtonForRow(targetRowOrIdentifier) {
    const row = typeof targetRowOrIdentifier === 'string' || targetRowOrIdentifier instanceof RegExp
      ? this.getRow(targetRowOrIdentifier).first()
      : targetRowOrIdentifier;
    return row.getByRole('menuitem', { name: /^more$/i })
      .or(row.getByRole('button', { name: /^more$/i }))
      .or(row.locator('button[aria-label="more"], button[aria-label*="action" i], [data-testid*="More"]'))
      .or(row.locator('svg[data-testid*="More"], svg[data-icon="more"]').locator('..'));
  }

  /**
   * Get Delete action button/menuitem directly from a specific row if present
   * @param {import('@playwright/test').Locator | string | RegExp} targetRowOrIdentifier
   */
  getDeleteButtonForRow(targetRowOrIdentifier) {
    const row = typeof targetRowOrIdentifier === 'string' || targetRowOrIdentifier instanceof RegExp
      ? this.getRow(targetRowOrIdentifier).first()
      : targetRowOrIdentifier;
    return row.getByRole('menuitem', { name: /delete/i })
      .or(row.getByRole('button', { name: /delete|remove/i }))
      .or(row.locator('button[aria-label*="delete" i], [data-testid*="delete"]'))
      .or(row.locator('svg[data-testid*="Delete"], svg[data-icon="delete"]').locator('..'));
  }

  // ==========================================
  // Action Helper Methods
  // ==========================================

  /**
   * Navigate to the Staff page
   */
  async goto() {
    await this.navigate(this.url);
    await this.dismissBannerIfPresent();
    await this.dataGrid.first().waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Clear staff search input cleanly
   */
  async clearSearch() {
    await this.searchInput.first().waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.first().clear();
    await this.page.waitForTimeout(500);
  }

  /**
   * Search staff by name, phone, or role
   * @param {string} query
   */
  async search(query) {
    await this.searchInput.first().waitFor({ state: 'visible', timeout: 10000 });
    await this.searchInput.first().clear();
    await this.searchInput.first().fill(query);
    await this.page.waitForTimeout(1000);
  }

  /**
   * Opens Add Staff ("Create Staff") dialog
   */
  async openAddStaff() {
    await this.dismissBannerIfPresent(1000);
    await this.addStaffButton.first().waitFor({ state: 'visible', timeout: 10000 });
    await this.addStaffButton.first().click();
    await expect(this.staffDialog).toBeVisible({ timeout: 8000 });
  }

  /**
   * Fill out the staff details form
   * @param {{ name?: string, phone?: string, email?: string, role?: string, isActive?: boolean }} details
   */
  async fillStaffDetails(details) {
    if (details.name) {
      await this.inputName.first().clear().catch(() => {});
      await this.inputName.first().fill(details.name);
    }
    if (details.phone) {
      if (await this.inputPhone.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.inputPhone.first().clear().catch(() => {});
        await this.inputPhone.first().fill(details.phone);
      }
    }
    if (details.role) {
      if (await this.roleDropdown.isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.roleDropdown.click();
        const roleOption = this.page.getByRole('option', { name: new RegExp(`^${details.role}$`, 'i') })
          .or(this.page.locator('[role="option"], .MuiMenuItem-root').filter({ hasText: new RegExp(`^${details.role}$`, 'i') }))
          .first();
        await expect(roleOption).toBeVisible({ timeout: 5000 });
        await roleOption.click();
      }
    }
    if (details.email) {
      if (await this.inputEmail.first().isVisible({ timeout: 1500 }).catch(() => false)) {
        await this.inputEmail.first().clear().catch(() => {});
        await this.inputEmail.first().fill(details.email);
      }
    }
    if (typeof details.isActive === 'boolean' && (await this.activeCheckbox.isVisible({ timeout: 1000 }).catch(() => false))) {
      const checked = await this.activeCheckbox.isChecked().catch(() => false);
      if (checked !== details.isActive) {
        await this.activeCheckbox.setChecked(details.isActive);
      }
    }
  }

  /**
   * Create a new staff member and wait for modal close
   * @param {{ name: string, phone: string, role?: string, email?: string, isActive?: boolean }} details
   */
  async createStaff(details) {
    await this.openAddStaff();
    await this.fillStaffDetails(details);
    await this.submitStaffForm();
  }

  /**
   * Opens Edit Staff modal for the specified staff row or identifier
   * @param {import('@playwright/test').Locator | string | RegExp} identifier
   */
  async openEditStaff(identifier) {
    const editBtn = this.getEditButtonForRow(identifier).first();
    await expect(editBtn).toBeVisible({ timeout: 10000 });
    await editBtn.click();
    await expect(this.staffDialog).toBeVisible({ timeout: 8000 });
  }

  /**
   * Edits an existing staff member and saves
   * @param {import('@playwright/test').Locator | string | RegExp} identifier
   * @param {{ name?: string, phone?: string, email?: string, role?: string, isActive?: boolean }} updates
   */
  async editStaff(identifier, updates) {
    await this.openEditStaff(identifier);
    await this.fillStaffDetails(updates);
    await this.submitStaffForm();
  }

  /**
   * Selects a specific existing staff member and edits only their assigned role
   * @param {import('@playwright/test').Locator | string | RegExp} identifier
   * @param {string} newRole
   */
  async editStaffRole(identifier, newRole) {
    await this.openEditStaff(identifier);
    await expect(this.roleDropdown).toBeVisible({ timeout: 5000 });
    await this.fillStaffDetails({ role: newRole });
    await this.submitStaffForm();
  }

  /**
   * Deletes an existing staff member via row "more" menu -> "Delete staff" -> confirmation dialog
   * @param {import('@playwright/test').Locator | string | RegExp} identifier
   * @param {boolean} [confirm=true]
   */
  async deleteStaff(identifier, confirm = true) {
    const moreBtn = this.getMoreButtonForRow(identifier).first();
    await expect(moreBtn).toBeVisible({ timeout: 10000 });
    await moreBtn.click();
    await expect(this.popoverMenu.first()).toBeVisible({ timeout: 5000 });
    await expect(this.menuItemDelete.first()).toBeVisible({ timeout: 5000 });
    await this.menuItemDelete.first().click();

    await expect(this.deleteConfirmDialog).toBeVisible({ timeout: 8000 });
    if (confirm) {
      await this.confirmDeleteButton.click();
    } else {
      await this.cancelDeleteButton.click();
    }
    await expect(this.deleteConfirmDialog).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }

  /**
   * Submit the staff form and wait for dialog dismissal
   */
  async submitStaffForm() {
    await this.saveButton.click();
    await expect(this.staffDialog).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }

  // ==========================================
  // Staff Leaves Helper Methods (/staff/leaves)
  // ==========================================

  /**
   * Converts DD/MM/YYYY, DD-MM-YYYY, or YYYY-MM-DD into YYYY-MM-DD for HTML date inputs.
   * @param {string} dateStr
   * @returns {string}
   */
  normalizeLeaveDateInput(dateStr) {
    const trimmed = String(dateStr).trim();
    if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
      return trimmed;
    }
    const dmyMatch = trimmed.match(/^(\d{2})[/-](\d{2})[/-](\d{4})$/);
    if (dmyMatch) {
      const [, day, month, year] = dmyMatch;
      return `${year}-${month}-${day}`;
    }
    throw new Error(`Unsupported leave date format "${dateStr}". Expected DD/MM/YYYY or YYYY-MM-DD.`);
  }

  /**
   * Formats a date string into UI display text such as "21 Dec 2026".
   * @param {string} dateStr
   * @returns {string}
   */
  formatLeaveDisplayDate(dateStr) {
    const iso = this.normalizeLeaveDateInput(dateStr);
    const [year, monthStr, dayStr] = iso.split('-');
    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthName = months[parseInt(monthStr, 10) - 1];
    const dayNum = parseInt(dayStr, 10);
    return `${dayNum} ${monthName} ${year}`;
  }

  /**
   * Navigate directly to the Staff Leaves page (/staff/leaves).
   */
  async gotoLeaves() {
    await this.navigate(this.leavesUrl);
    await this.dismissBannerIfPresent();
  }

  /**
   * Switch between sub-tabs inside /staff/leaves.
   * @param {'overview' | 'requests' | 'calendar' | 'balances' | 'types' | 'mine'} tabName
   */
  async openLeavesTab(tabName) {
    const tabMap = {
      overview: this.leavesOverviewTab,
      requests: this.leavesRequestsTab,
      calendar: this.leavesCalendarTab,
      balances: this.leavesBalancesTab,
      types: this.leavesTypesTab,
      mine: this.myLeavesTab,
    };
    const targetTab = tabMap[tabName.toLowerCase()];
    if (!targetTab) {
      throw new Error(`Unknown staff leaves tab "${tabName}".`);
    }
    await expect(targetTab.first()).toBeVisible({ timeout: 10000 });
    await targetTab.first().click();
    await expect(targetTab.first()).toHaveAttribute('aria-checked', 'true', { timeout: 10000 });
    await this.waitForAppReady();
  }

  /**
   * Click the "Apply for leave" button and wait for the dialog to open.
   */
  async openApplyLeaveDialog() {
    await this.dismissBannerIfPresent(1000);
    await expect(this.applyLeaveButton.first()).toBeVisible({ timeout: 10000 });
    await this.applyLeaveButton.first().click();
    await expect(this.applyLeaveDialog).toBeVisible({ timeout: 8000 });
  }

  /**
   * Open the Leave type dropdown and select the requested leave option (e.g. "Casual leave").
   * @param {string} leaveType
   */
  async selectLeaveType(leaveType) {
    const pattern = new RegExp(escapeRegExp(leaveType), 'i');
    await expect(this.leaveTypeDropdown).toBeVisible({ timeout: 5000 });
    await this.leaveTypeDropdown.click();

    const listbox = this.page.locator('[role="listbox"]').last();
    await expect(listbox).toBeVisible({ timeout: 5000 });
    const option = listbox.getByRole('option', { name: pattern }).first();
    await expect(option).toBeVisible({ timeout: 5000 });
    await option.click();
    await expect(listbox).toBeHidden({ timeout: 5000 });
    await expect(this.leaveTypeDropdown).toContainText(pattern, { timeout: 5000 });
  }

  /**
   * Fill From and To date input boxes inside the Apply for leave dialog.
   * Accepts DD/MM/YYYY (e.g. "21/12/2026") or YYYY-MM-DD (e.g. "2026-12-21").
   * @param {string} fromDate
   * @param {string} [toDate=fromDate]
   */
  async fillLeaveDates(fromDate, toDate = fromDate) {
    const fromIso = this.normalizeLeaveDateInput(fromDate);
    const toIso = this.normalizeLeaveDateInput(toDate);

    await expect(this.leaveFromDateInput).toBeVisible({ timeout: 5000 });
    await this.leaveFromDateInput.fill(fromIso);
    await expect(this.leaveFromDateInput).toHaveValue(fromIso);

    await expect(this.leaveToDateInput).toBeVisible({ timeout: 5000 });
    await this.leaveToDateInput.fill(toIso);
    await expect(this.leaveToDateInput).toHaveValue(toIso);
  }

  /**
   * Populates the open Apply for leave dialog fields.
   * @param {{ leaveType: string, fromDate: string, toDate: string, halfDay: boolean, reason?: string }} options
   */
  async _populateApplyLeaveForm({ leaveType, fromDate, toDate, halfDay, reason }) {
    await this.selectLeaveType(leaveType);
    await this.fillLeaveDates(fromDate, toDate);

    if (halfDay && (await this.leaveHalfDaySwitch.isVisible({ timeout: 1000 }).catch(() => false))) {
      const checked = await this.leaveHalfDaySwitch.isChecked().catch(() => false);
      if (!checked) {
        await this.leaveHalfDaySwitch.setChecked(true);
      }
    }

    if (reason && (await this.leaveReasonInput.isVisible({ timeout: 1000 }).catch(() => false))) {
      await this.leaveReasonInput.fill(reason);
    }
  }

  /**
   * Submit the Apply for leave dialog via "Send request" and wait for dismissal.
   */
  async submitLeaveRequest() {
    await expect(this.sendLeaveRequestButton).toBeVisible({ timeout: 5000 });
    await expect(this.sendLeaveRequestButton).toBeEnabled({ timeout: 5000 });
    await this.sendLeaveRequestButton.click();
    await expect(this.applyLeaveDialog).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }

  /**
   * Filters a list of leave elements by date, leave type, and status text.
   * @param {import('@playwright/test').Locator} baseLocator
   * @param {string} dateDisplay - e.g. "21 Dec 2026"
   * @param {string} [leaveType]
   * @param {string} [status]
   */
  _filterLeaveEntries(baseLocator, dateDisplay, leaveType, status) {
    let items = baseLocator.filter({ hasText: new RegExp(escapeRegExp(dateDisplay), 'i') });
    if (leaveType) {
      items = items.filter({ hasText: new RegExp(escapeRegExp(leaveType), 'i') });
    }
    if (status) {
      items = items.filter({ hasText: new RegExp(`\\b${escapeRegExp(status)}\\b`, 'i') });
    }
    return items;
  }

  /**
   * Get a leave request card in the "My leaves" tab filtered by date, leave type, and status.
   * @param {string} dateDisplay - e.g. "21 Dec 2026"
   * @param {string} [leaveType]
   * @param {string} [status]
   */
  getMyLeaveCard(dateDisplay, leaveType, status) {
    return this._filterLeaveEntries(this.myLeaveCards, dateDisplay, leaveType, status);
  }

  /**
   * Get a leave request table row in the "Requests" tab filtered by date, leave type, and status.
   * @param {string} dateDisplay - e.g. "21 Dec 2026"
   * @param {string} [leaveType]
   * @param {string} [status]
   */
  getLeaveRequestRow(dateDisplay, leaveType, status) {
    return this._filterLeaveEntries(this.leaveRequestRows, dateDisplay, leaveType, status);
  }

  /**
   * Withdraw a matching pending leave request from "My leaves" so tests stay idempotent.
   * Returns true if a pending request was found and withdrawn, false otherwise.
   * @param {string} dateDisplay - e.g. "21 Dec 2026"
   * @param {string} [leaveType='Casual leave']
   */
  async withdrawPendingLeave(dateDisplay, leaveType = 'Casual leave') {
    await this.openLeavesTab('mine');
    const pendingCard = this.getMyLeaveCard(dateDisplay, leaveType, 'Pending').first();
    const isPendingVisible = await pendingCard.isVisible({ timeout: 2500 }).catch(() => false);
    if (!isPendingVisible) {
      return false;
    }

    const withdrawBtn = pendingCard.getByRole('button', { name: /^withdraw$/i }).first();
    await expect(withdrawBtn).toBeVisible({ timeout: 5000 });
    await withdrawBtn.click();

    await expect(this.withdrawConfirmDialog).toBeVisible({ timeout: 8000 });
    await expect(this.confirmWithdrawButton).toBeVisible({ timeout: 5000 });
    await this.confirmWithdrawButton.click();
    await expect(this.withdrawConfirmDialog).toBeHidden({ timeout: 15000 });
    await expect(pendingCard).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
    return true;
  }

  /**
   * Complete Apply for leave flow from /staff/leaves:
   * clicks "Apply for leave", selects leave type, fills From/To dates, and clicks "Send request".
   * Automatically cleans up any stale pending leave for the exact target date before re-opening.
   *
   * @param {{ leaveType?: string, fromDate: string, toDate?: string, halfDay?: boolean, reason?: string }} options
   */
  async applyForLeave({ leaveType = 'Casual leave', fromDate, toDate = fromDate, halfDay = false, reason } = {}) {
    const displayDate = this.formatLeaveDisplayDate(fromDate);
    const formOptions = { leaveType, fromDate, toDate, halfDay, reason };

    await this.openApplyLeaveDialog();
    await this._populateApplyLeaveForm(formOptions);

    // Self-heal if a leftover pending leave on the exact target date blocks Send request
    const overlapWarning = this.applyLeaveDialog.getByText(/overlaps a pending leave/i);
    if (await overlapWarning.isVisible({ timeout: 500 }).catch(() => false)) {
      await this.cancelApplyLeaveButton.click();
      await expect(this.applyLeaveDialog).toBeHidden({ timeout: 5000 });
      const cleared = await this.withdrawPendingLeave(displayDate, leaveType);
      if (!cleared) {
        throw new Error(`Leave request for ${displayDate} (${leaveType}) overlaps an existing non-withdrawable leave.`);
      }
      await this.openApplyLeaveDialog();
      await this._populateApplyLeaveForm(formOptions);
    }

    await expect(this.applyLeaveSummary).toContainText(
      new RegExp(escapeRegExp(displayDate), 'i'),
      { timeout: 5000 }
    );
    await this.submitLeaveRequest();
  }
}

module.exports = { StaffPage };
