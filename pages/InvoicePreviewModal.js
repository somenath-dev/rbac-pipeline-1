// @ts-check
const { expect } = require('@playwright/test');
const { BasePage } = require('./BasePage.js');

/** @param {string} text e.g. "₹6100.00" or "₹6,100" */
const toAmount = (text) => Number(text.replace(/[^\d.-]/g, ''));

/**
 * Page Object Model for the "Invoice Preview" dialog.
 * The same dialog opens from the Sales orders row, the order drawer, the Payments row
 * and the payment details drawer.
 */
class InvoicePreviewModal extends BasePage {
  /**
   * @param {import('@playwright/test').Page} page
   */
  constructor(page) {
    super(page);
    this.dialog = page.getByRole('dialog', { name: /invoice preview/i });
    this.closeButton = this.dialog.getByRole('button', { name: 'Close', exact: true });
    this.thermalButton = this.dialog.getByRole('button', { name: 'Thermal (80mm)' });
    this.a4Button = this.dialog.getByRole('button', { name: 'A4 / Office' });
    this.whatsappButton = this.dialog.getByRole('button', { name: 'WhatsApp' });
    this.columnHeaders = this.dialog.getByRole('columnheader');
    this.itemRows = this.dialog.locator('tbody tr');
    this.editableFields = this.dialog.locator('input, textarea, select, [contenteditable="true"]');
  }

  async waitUntilLoaded() {
    await expect(this.dialog).toBeVisible({ timeout: 15000 });
    await expect(this.dialog.getByText('Invoice no.:')).toBeVisible({ timeout: 15000 });
  }

  async close() {
    await this.closeButton.click();
    await expect(this.dialog).toBeHidden({ timeout: 10000 });
  }

  /**
   * Read the whole invoice into a plain object.
   * Amounts that are not on the invoice are null.
   */
  async read() {
    await this.waitUntilLoaded();
    const lines = (await this.dialog.locator('p').allInnerTexts()).map((l) => l.trim());

    /** @param {string} label */
    const field = (label) => {
      const line = lines.find((l) => l.startsWith(`${label}:`));
      return line ? line.slice(label.length + 1).trim() : null;
    };
    /** @param {string} label */
    const amount = (label) => {
      const index = lines.indexOf(label);
      return index >= 0 ? toAmount(lines[index + 1]) : null;
    };

    const items = [];
    for (const row of await this.itemRows.all()) {
      const cells = await row.getByRole('cell').allInnerTexts();
      items.push({
        position: Number(cells[0]),
        text: cells[1],
        rate: toAmount(cells[2]),
        quantity: Number(cells[3]),
        amount: toAmount(cells[4]),
      });
    }

    return {
      lines,
      text: await this.dialog.innerText(),
      invoiceNumber: field('Invoice no.'),
      invoiceDate: field('Invoice date'),
      dueDate: field('Due date'),
      customer: field('Customer'),
      mobile: field('Mobile'),
      staff: field('Staff'),
      paymentMethod: field('Payment'),
      orderNumber: field('Order'),
      paymentReference: field('Payment ref.'),
      amountInWords: field('Total amount (in words)'),
      items,
      subtotal: amount('Subtotal'),
      total: amount('Total'),
      paid: amount('Paid'),
      balanceDue: amount('Balance due'),
      refunded: amount('Refunded'),
    };
  }
}

module.exports = { InvoicePreviewModal };
