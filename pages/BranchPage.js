// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Multi-Branch Operations.
 * Handles locating, switching, and strictly verifying active branches before test execution:
 * - 'Main Branch'
 * - 'max branch'
 * - 'basic branch'
 */
class BranchPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    // 1. Current Branch Trigger Button in Header/Sidebar
    this.branchTrigger = page.locator('button[aria-label*="Current branch" i]')
      .or(page.locator('header, nav, aside').locator('button, [role="button"]').filter({
        has: page.locator('p, span').filter({ hasText: /branch/i })
      }))
      .or(page.locator('[data-testid="branch-select"], [data-testid="branch-selector"], .branch-selector'))
      .first();

    // 2. Branch Dropdown Menu & Menuitems
    this.branchMenu = page.locator('[role="menu"], .MuiMenu-paper, [data-testid*="branch-menu"]').first();
    this.menuItems = page.locator('[role="menuitem"], [role="option"], li.MuiMenuItem-root');

    // 3. Specific Branch Options
    this.mainBranchOption = this.menuItems.filter({ hasText: /^Main Branch/i }).first();
    this.maxBranchOption = this.menuItems.filter({ hasText: /^max branch/i }).first();
    this.basicBranchOption = this.menuItems.filter({ hasText: /^basic branch/i }).first();

    // 4. State & Dismissal Elements
    this.switchingIndicator = page.locator('text=/switching branch/i, [aria-busy="true"]');
    this.laterButton = page.getByRole('button', { name: /^(later|got it)$/i })
      .or(page.locator('button, [role="button"]').filter({ hasText: /later|got it/i }))
      .first();
  }

  /**
   * Normalizes any input branch name variant to its standard keyword.
   * @param {string} branchName - e.g. 'Main Branch', 'max branch', 'basic branch', 'max-plan', etc.
   * @returns {'main' | 'max' | 'basic'}
   */
  getBranchKeyword(branchName) {
    if (/max/i.test(branchName)) return 'max';
    if (/basic/i.test(branchName)) return 'basic';
    return 'main';
  }

  /**
   * Resolves the canonical branch name.
   * @param {string} branchName
   * @returns {'Main Branch' | 'max branch' | 'basic branch'}
   */
  getCanonicalName(branchName) {
    const keyword = this.getBranchKeyword(branchName);
    if (keyword === 'max') return 'max branch';
    if (keyword === 'basic') return 'basic branch';
    return 'Main Branch';
  }

  /**
   * Reads the currently displayed active branch text from the UI without side effects.
   * @param {number} [waitTimeout=4000]
   * @returns {Promise<string>}
   */
  async getCurrentBranchText(waitTimeout = 4000) {
    if (waitTimeout > 0) {
      await this.branchTrigger.waitFor({ state: 'visible', timeout: waitTimeout }).catch(() => {});
    }
    const isVisible = await this.branchTrigger.isVisible().catch(() => false);
    if (!isVisible) return '';
    const text = (await this.branchTrigger.innerText().catch(() => '')) || '';
    return text.replace(/\s+/g, ' ').trim();
  }

  /**
   * Asserts and verifies that the active branch matches the expected branch.
   * @param {string} expectedBranchName - 'Main Branch' | 'max branch' | 'basic branch'
   */
  async verifyBranch(expectedBranchName) {
    const keyword = this.getBranchKeyword(expectedBranchName);
    const keywordRegex = new RegExp(keyword, 'i');

    await this.dismissBannerIfPresent(1500);
    await expect(this.branchTrigger).toBeVisible({ timeout: 10000 });

    // Verify button displays target branch and has finished any transition
    await expect(this.branchTrigger).toHaveText(keywordRegex, { timeout: 15000 });
    await expect(this.branchTrigger).not.toHaveText(/switching/i, { timeout: 15000 });
  }

  /**
   * Opens the branch selection dropdown menu.
   */
  async openBranchMenu() {
    await this.dismissBannerIfPresent(1500);
    await this.branchTrigger.waitFor({ state: 'visible', timeout: 5000 });
    try {
      await this.branchTrigger.click({ timeout: 5000 });
    } catch {
      await this.dismissBannerIfPresent(2000);
      await this.branchTrigger.click({ timeout: 5000 });
    }
    await this.page.waitForTimeout(500);
  }

  /**
   * Switches to the specified branch and waits for transition to complete.
   * Restores the starting route if switching branches redirects to Dashboard ('/').
   * Retries once if Firestore/SPA navigation transiently reverts the selected branch.
   * @param {string} targetBranchName - 'Main Branch' | 'max branch' | 'basic branch'
   */
  async switchBranch(targetBranchName) {
    const keyword = this.getBranchKeyword(targetBranchName);
    const keywordRegex = new RegExp(keyword, 'i');

    await this.dismissBannerIfPresent(1500);

    const isVisible = await this.branchTrigger
      .waitFor({ state: 'visible', timeout: 5000 })
      .then(() => true)
      .catch(() => false);
    if (!isVisible) {
      return;
    }

    // Check if already on the target branch
    let currentText = await this.getCurrentBranchText(0);
    if (keywordRegex.test(currentText) && !/switching/i.test(currentText)) {
      return;
    }

    // Remember current path (e.g. '/members') because ScoreFit redirects to '/' on branch switch
    const startPath = new URL(this.page.url()).pathname;

    for (let retry = 0; retry < 2; retry++) {
      // Open dropdown menu
      await this.openBranchMenu();

      // Select the option matching target keyword
      const option = this.menuItems.filter({ hasText: keywordRegex }).first();
      await option.waitFor({ state: 'visible', timeout: 5000 });
      await option.click({ timeout: 5000 });

      // Wait for "Switching branch…" transition to complete
      for (let attempt = 0; attempt < 20; attempt++) {
        await this.page.waitForTimeout(1000);
        currentText = await this.getCurrentBranchText(0);
        if (keywordRegex.test(currentText) && !/switching/i.test(currentText)) {
          break;
        }
      }

      // Allow Firestore user doc / activeBranchId snapshot to settle after UI text updates
      await this.page.waitForTimeout(600);

      // Dismiss any popup that appears upon branch switch (e.g. trial reminder)
      await this.dismissBannerIfPresent(1500);
      await this.waitForAppReady();

      // If ScoreFit redirected away from the test's route (e.g. to '/'), return cleanly via SPA sidebar
      const currentPath = new URL(this.page.url()).pathname;
      if (startPath && startPath !== '/' && currentPath !== startPath) {
        if (/^\/members/i.test(startPath)) {
          const membersNav = this.page.locator('nav').getByRole('link', { name: /^members$/i })
            .or(this.page.locator('nav').getByRole('button', { name: /^members$/i }))
            .or(this.navSidebar.getByText(/^members$/i))
            .first();
          const navVisible = await membersNav.waitFor({ state: 'visible', timeout: 4000 }).then(() => true).catch(() => false);
          if (navVisible) {
            await membersNav.click({ timeout: 5000 });
            await this.waitForAppReady();
          } else {
            await this.navigate(startPath);
          }
        } else {
          await this.navigate(startPath);
        }
        await this.dismissBannerIfPresent(1500);
      }

      currentText = await this.getCurrentBranchText(4000);
      if (keywordRegex.test(currentText) && !/switching/i.test(currentText)) {
        break;
      }
    }

    // Strictly verify branch switch was successful
    await this.verifyBranch(targetBranchName);
  }

  /**
   * Ensures active branch matches the required branch before executing a test.
   * If already on the branch, verifies it; if not, switches to it and verifies.
   * @param {string} requiredBranchName - 'Main Branch' | 'max branch' | 'basic branch'
   */
  async ensureBranch(requiredBranchName) {
    const keyword = this.getBranchKeyword(requiredBranchName);
    const currentText = await this.getCurrentBranchText();

    if (!new RegExp(keyword, 'i').test(currentText) || /switching/i.test(currentText)) {
      await this.switchBranch(requiredBranchName);
    } else {
      await this.verifyBranch(requiredBranchName);
    }
  }

  /**
   * Verifies that all 3 branches ("Main Branch", "max branch", "basic branch") exist in the dropdown.
   */
  async verifyAllThreeBranchesExist() {
    await this.openBranchMenu();
    await expect(this.mainBranchOption).toBeVisible({ timeout: 5000 });
    await expect(this.maxBranchOption).toBeVisible({ timeout: 5000 });
    await expect(this.basicBranchOption).toBeVisible({ timeout: 5000 });
    await this.page.keyboard.press('Escape').catch(() => {});
  }
}

module.exports = { BranchPage };
