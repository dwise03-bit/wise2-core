import { HvacPriceItemKind } from '@prisma/client';
import { parsePriceBookCsv, serializePriceBookCsv } from './price-csv.util';
import { buildReadingComparison } from './reading-comparison.util';
import { detectUploadKind, assertSafeStoredName } from './upload-magic.util';

describe('HVAC phase 2 utilities', () => {
  it('parses valid CSV rows and reports row errors', () => {
    const csv = `code,name,description,category,kind,cost,price,taxable
,Compressor repair,Replace valve,Repairs,flat_rate,45.00,199.00,yes
BAD,,,,,x,,
`;
    const { rows, errors } = parsePriceBookCsv(csv);
    expect(rows).toHaveLength(1);
    expect(rows[0].kind).toBe(HvacPriceItemKind.FLAT_RATE);
    expect(rows[0].unitPriceCents).toBe(19900);
    expect(rows[0].unitCostCents).toBe(4500);
    expect(errors.length).toBeGreaterThan(0);
  });

  it('round-trips export CSV', () => {
    const csv = serializePriceBookCsv([
      {
        name: 'Trip charge',
        kind: 'LABOR',
        unitPriceCents: 8900,
        taxable: false,
      },
    ]);
    const parsed = parsePriceBookCsv(csv);
    expect(parsed.errors).toHaveLength(0);
    expect(parsed.rows[0].unitPriceCents).toBe(8900);
  });

  it('builds reading comparison between test-in and test-out', () => {
    const comparison = buildReadingComparison([
      {
        kind: 'TEST_IN',
        capturedAt: '2026-01-01T10:00:00.000Z',
        superheatF: 10,
        deltaTF: 12,
      },
      {
        kind: 'TEST_OUT',
        capturedAt: '2026-01-01T12:00:00.000Z',
        superheatF: 14,
        deltaTF: 18,
      },
    ]);
    expect(comparison?.metrics.find((m) => m.label.startsWith('Superheat'))?.delta).toBe(4);
  });

  it('detects upload magic bytes and rejects path tricks', () => {
    const png = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]);
    expect(detectUploadKind(png)?.mimeType).toBe('image/png');
    expect(() => assertSafeStoredName('../evil.jpg')).toThrow();
  });
});