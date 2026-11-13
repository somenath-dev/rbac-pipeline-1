// @ts-check
const { BasePage } = require('./BasePage.js');

/**
 * Page Object Model for ScoreFit Billing & Invoices.
 */
class BillingPage extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);

    this.billingHeading = page.getByRole('heading', { name: /billing & invoices/i }).or(page.locator('h1, h2').filter({ hasText: /billing/i }));
    this.activatePlanButton = page.getByRole('button', { name: /activate plan/i });
    this.monthlyTab = page.getByRole('button', { name: /monthly/i }).or(page.getByText('Monthly', { exact: true }));
    this.sixMonthsTab = page.getByRole('button', { name: /6 months/i }).or(page.getByText('6 months', { exact: true }));
    this.yearlyTab = page.getByRole('button', { name: /yearly/i }).or(page.getByText('Yearly', { exact: true }));
    this.invoicesTable = page.locator('table, [role="grid"], .invoice-list');
  }

  async goto() {
    await this.navigate('/billing-invoice');
  }
}

module.exports = { BillingPage };

