import { Decimal } from '@prisma/client/runtime/library';

export type QuoteLineInput = {
  quantity: number | string | Decimal;
  unitPriceCents: number;
  taxable: boolean;
};

export function lineTotalCents(quantity: number, unitPriceCents: number): number {
  return Math.round(quantity * unitPriceCents);
}

/** Tax per line, rounded half up (positive cents). */
export function lineTaxCents(
  lineTotal: number,
  taxRateBps: number,
  taxable: boolean,
): number {
  if (!taxable || taxRateBps <= 0) return 0;
  return Math.round((lineTotal * taxRateBps) / 10_000);
}

export function sumQuoteOption(
  lines: QuoteLineInput[],
  taxRateBps: number,
): { subtotalCents: number; taxCents: number; totalCents: number; lineTotals: number[] } {
  const lineTotals = lines.map((line) => {
    const qty = Number(line.quantity);
    return lineTotalCents(qty, line.unitPriceCents);
  });
  const subtotalCents = lineTotals.reduce((a, b) => a + b, 0);
  let taxCents = 0;
  lines.forEach((line, i) => {
    taxCents += lineTaxCents(lineTotals[i], taxRateBps, line.taxable);
  });
  return { subtotalCents, taxCents, totalCents: subtotalCents + taxCents, lineTotals };
}