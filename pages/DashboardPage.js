// @ts-check
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Dashboard.
 */
class DashboardPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    this.dashboardHeading = page.getByRole('heading', { name: /dashboard/i }).or(page.locator('h1, h2').filter({ hasText: /dashboard/i }));
    this.branchDropdown = page.locator('[data-testid="branch-select"]').or(page.locator('.branch-selector, [role="button"]:has-text("Branch")')).first();
    this.summaryCards = page.locator('.summary-card, .metric-card, [data-testid*="stat-card"]');
    this.quickActions = page.locator('[data-testid="quick-actions"], .quick-actions');
  }

  async goto() {
    await this.navigate('/dashboard');
  }
}

module.exports = { DashboardPage };

