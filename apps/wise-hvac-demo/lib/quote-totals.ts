export type QuoteLineInput = {
  quantity: number;
  unitPriceCents: number;
  taxable: boolean;
};

export function sumQuoteOption(
  lines: QuoteLineInput[],
  taxRateBps: number,
): { subtotalCents: number; taxCents: number; totalCents: number; lineTotals: number[] } {
  const lineTotals = lines.map((line) => Math.round(line.quantity * line.unitPriceCents));
  const subtotalCents = lineTotals.reduce((a, b) => a + b, 0);
  let taxCents = 0;
  lines.forEach((line, i) => {
    if (line.taxable && taxRateBps > 0) {
      taxCents += Math.round((lineTotals[i] * taxRateBps) / 10_000);
    }
  });
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents, lineTotals };
}