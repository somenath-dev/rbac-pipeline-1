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

    // ==========================================
    // 3. Staff Form (Add / Edit Modal or Drawer)
    // ==========================================
    this.staffDialog = page.getByRole('dialog')
      .or(page.locator('.MuiDialog-root, [role="dialog"], .MuiDrawer-paper'))
      .filter({ hasText: /staff details|add staff|create staff|edit staff|update staff/i });

    this.inputName = this.staffDialog.getByLabel(/name/i)
      .or(this.staffDialog.locator('input[name="name"], input[placeholder*="name" i]'));
    this.inputPhone = this.staffDialog.getByLabel(/phone/i)
      .or(this.staffDialog.locator('input[name="phone"], input[type="tel"]'));
    this.inputEmail = this.staffDialog.getByLabel(/email/i)
      .or(this.staffDialog.locator('input[name="email"], input[type="email"]'));
    this.roleDropdown = this.staffDialog.getByLabel(/role/i)
      .or(this.staffDialog.locator('[role="combobox"], select, input[name="role"], .MuiSelect-select'));
    this.inviteCheckbox = this.staffDialog.getByLabel(/send a login invite/i)
      .or(this.staffDialog.locator('input[type="checkbox"]'));

    this.saveButton = this.staffDialog.getByRole('button', { name: /save|update|confirm|create staff|invite/i })
      .or(this.staffDialog.locator('button[type="submit"]'));
    this.cancelButton = this.staffDialog.getByRole('button', { name: /cancel|close/i });

    // ==========================================
    // 4. Action Popover Menu & Delete Confirmation Dialog
    // ==========================================
    this.popoverMenu = page.locator('[role="menu"], .MuiPopover-root, .MuiMenu-root');
    this.menuItemEdit = this.popoverMenu.getByRole('menuitem', { name: /^edit$/i });
    this.menuItemDelete = this.popoverMenu.getByRole('menuitem', { name: /delete|remove/i })
      .or(this.popoverMenu.locator('text=/delete|remove/i'));

    this.deleteConfirmDialog = page.getByRole('dialog')
      .or(page.getByRole('alertdialog'))
      .filter({ hasText: /delete|remove|confirm|permanently/i });
    this.confirmDeleteButton = this.deleteConfirmDialog.getByRole('button', { name: /delete|confirm|yes|remove/i })
      .filter({ hasNotText: /cancel/i });
    this.cancelDeleteButton = this.deleteConfirmDialog.getByRole('button', { name: /cancel/i });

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
    const regex = typeof identifier === 'string' ? new RegExp(identifier, 'i') : identifier;
    return this.dataRows.filter({ hasText: regex });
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
    await this.dataGrid.first().waitFor({ state: 'visible', timeout: 20000 });
  }

  /**
   * Fill out the staff details form
   * @param {{ name?: string, phone?: string, email?: string, role?: string }} details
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
    if (details.email) {
      if (await this.inputEmail.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.inputEmail.first().clear().catch(() => {});
        await this.inputEmail.first().fill(details.email);
      }
    }
    if (details.role) {
      if (await this.roleDropdown.first().isVisible({ timeout: 2000 }).catch(() => false)) {
        await this.roleDropdown.first().click();
        await this.page.waitForTimeout(500);
        const roleOption = this.page.locator('[role="option"], .MuiMenuItem-root, option')
          .filter({ hasText: new RegExp(`^${details.role}$`, 'i') })
          .or(this.page.locator(`[role="option"]:has-text("${details.role}")`));
        await roleOption.first().click();
        await this.page.waitForTimeout(500);
      }
    }
  }

  /**
   * Submit the staff form and wait for dialog dismissal
   */
  async submitStaffForm() {
    await this.saveButton.first().click();
    await expect(this.staffDialog.first()).toBeHidden({ timeout: 15000 });
    await this.waitForAppReady();
  }
}

module.exports = { StaffPage };
