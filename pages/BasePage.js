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
   * Navigate to a relative path and wait for the SPA root & progress indicators to settle.
   * Automatically recovers once if a transient CDN reset leaves the SPA root blank.
   * @param {string} path
   */
  async navigate(path) {
    await this.page.goto(path);
    const mounted = await this.page.locator('#root').evaluate((el) => el && el.children.length > 0).catch(() => false);
    if (!mounted) {
      await this.page.waitForFunction(
        () => {
          const root = document.getElementById('root');
          return !!(root && root.children.length > 0);
        },
        null,
        { timeout: 8000 }
      ).catch(async () => {
        await this.page.reload({ waitUntil: 'domcontentloaded' }).catch(() => {});
      });
    }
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
   * If any post-login banner, popup, or trial modal is present with a "Later" or "Got it" button, click it.
   * Uses bounded waitFor/click timeouts and waits for hide to avoid hanging on exit animations.
   * @param {number} [timeout=2500]
   */
  async dismissBannerIfPresent(timeout = 2500) {
    const dismissButton = this.page.getByRole('button', { name: /^(later|got it)$/i })
      .or(this.page.locator('[role="dialog"] button, .MuiDialog-root button').filter({ hasText: /later|got it/i }))
      .or(this.page.locator('[data-testid*="later" i], [aria-label*="later" i]'))
      .first();

    try {
      await dismissButton.waitFor({ state: 'visible', timeout });
      await dismissButton.click({ timeout: 3000 });
      await dismissButton.waitFor({ state: 'hidden', timeout: 3000 }).catch(() => {});
      await this.waitForAppReady();
    } catch {
      // Banner not present or finished closing during transition; continue cleanly
    }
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

  /**
   * Switch and ensure active branch if branch selector is available.
   * Standardized to: 'Main Branch', 'max branch', 'basic branch'.
   * Delegates to dedicated BranchPage POM.
   * @param {string} branchName
   */
  async selectBranch(branchName) {
    const { BranchPage } = require('./BranchPage.js');
    const branchPage = new BranchPage(this.page);
    await branchPage.ensureBranch(branchName);
  }
}

module.exports = { BasePage };
