// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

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
}

module.exports = { StaffPage };
