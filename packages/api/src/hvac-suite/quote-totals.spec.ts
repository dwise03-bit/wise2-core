import { lineTaxCents, sumQuoteOption } from './quote-totals';

describe('quote-totals', () => {
  it('rounds tax half up per line at 825 bps', () => {
    expect(lineTaxCents(1000, 825, true)).toBe(83);
    expect(lineTaxCents(999, 825, true)).toBe(82);
  });

  it('sums option subtotal, tax, and total', () => {
    const result = sumQuoteOption(
      [
        { quantity: 1, unitPriceCents: 15000, taxable: true },
        { quantity: 2, unitPriceCents: 2500, taxable: false },
      ],
      825,
    );
    expect(result.subtotalCents).toBe(20000);
    expect(result.taxCents).toBe(Math.round((15000 * 825) / 10_000));
    expect(result.totalCents).toBe(result.subtotalCents + result.taxCents);
  });
});