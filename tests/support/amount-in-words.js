// @ts-check
const ONES = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve',
  'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
const TENS = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

/** @param {number} n 0 to 99 */
const belowHundred = (n) => (n < 20 ? ONES[n] : `${TENS[Math.floor(n / 10)]} ${ONES[n % 10]}`.trim());

/**
 * Whole rupees in words, Indian system (thousand, lakh, crore). Example: 6100 -> "Six Thousand One Hundred".
 * @param {number} rupees
 */
function rupeesInWords(rupees) {
  if (!Number.isInteger(rupees) || rupees < 0) throw new Error(`Whole, positive rupees only: ${rupees}`);
  if (rupees === 0) return 'Zero';
  const parts = [];
  const crore = Math.floor(rupees / 1e7);
  if (crore) parts.push(rupeesInWords(crore), 'Crore');
  const lakh = Math.floor((rupees % 1e7) / 1e5);
  if (lakh) parts.push(belowHundred(lakh), 'Lakh');
  const thousand = Math.floor((rupees % 1e5) / 1e3);
  if (thousand) parts.push(belowHundred(thousand), 'Thousand');
  const hundred = Math.floor((rupees % 1e3) / 100);
  if (hundred) parts.push(ONES[hundred], 'Hundred');
  if (rupees % 100) parts.push(belowHundred(rupees % 100));
  return parts.join(' ');
}

module.exports = { rupeesInWords };
