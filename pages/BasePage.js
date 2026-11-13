// @ts-check
const { expect } = require('@playwright/test');

/**
 * BasePage containing shared navigation, loading bar handling, and common elements.
 */
class BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    this.page = page;
    this.progressBar = page.getByRole('progressbar');
    this.navSidebar = page.locator('nav, aside, [role="navigation"]');
  }

  /**
   * Navigate to a relative path and wait for progress indicators to settle.
   * @param {string} path
   */
  async navigate(path) {
    await this.page.goto(path);
    await this.waitForAppReady();
  }

  /**
   * Wait for loaders and progress indicators to clear cleanly without unsafe page reloads.
   */
  async waitForAppReady() {
    await this.progressBar.waitFor({ state: 'hidden', timeout: 10000 }).catch(() => {});
    await this.page.waitForLoadState('domcontentloaded').catch(() => {});
  }

  /**
   * Check whether a navigation menu item is visible in the sidebar.
   * @param {string} label
   */
  async isNavVisible(label) {
    const navItem = this.page.getByRole('link', { name: new RegExp(label, 'i') })
      .or(this.navSidebar.getByText(label, { exact: false }));
    return await navItem.first().isVisible().catch(() => false);
  }

  /**
   * Click a navigation menu item in the sidebar.
   * @param {string} label
   */
  async clickNav(label) {
    const navItem = this.page.getByRole('link', { name: new RegExp(label, 'i') })
      .or(this.navSidebar.getByText(label, { exact: false }));
    await navItem.first().click();
    await this.waitForAppReady();
  }
}

module.exports = { BasePage };
