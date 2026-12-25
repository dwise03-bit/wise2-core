import { HvacPriceItemKind } from '@prisma/client';

export type PriceCsvRow = {
  rowNumber: number;
  code?: string;
  name: string;
  description?: string;
  category?: string;
  kind: HvacPriceItemKind;
  unitCostCents?: number;
  unitPriceCents: number;
  taxable: boolean;
};

export type PriceCsvRowError = {
  rowNumber: number;
  message: string;
};

const KIND_ALIASES: Record<string, HvacPriceItemKind> = {
  service: HvacPriceItemKind.SERVICE,
  material: HvacPriceItemKind.MATERIAL,
  part: HvacPriceItemKind.MATERIAL,
  parts: HvacPriceItemKind.MATERIAL,
  equipment: HvacPriceItemKind.EQUIPMENT,
  labor: HvacPriceItemKind.LABOR,
  flat: HvacPriceItemKind.FLAT_RATE,
  flat_rate: HvacPriceItemKind.FLAT_RATE,
  flatrate: HvacPriceItemKind.FLAT_RATE,
};

function parseCsvLine(line: string): string[] {
  const out: string[] = [];
  let current = '';
  let inQuotes = false;
  for (let i = 0; i < line.length; i += 1) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"') {
        if (line[i + 1] === '"') {
          current += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        current += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      out.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  out.push(current.trim());
  return out;
}

function parseMoneyToCents(raw: string, label: string): number | null {
  const cleaned = raw.replace(/[$,\s]/g, '');
  if (!cleaned) return null;
  if (!/^-?\d+(\.\d{1,2})?$/.test(cleaned)) {
    throw new Error(`${label} must be a dollar amount with up to two decimals`);
  }
  const negative = cleaned.startsWith('-');
  const abs = negative ? cleaned.slice(1) : cleaned;
  const [whole, frac = ''] = abs.split('.');
  const cents = Number(whole) * 100 + Number((frac + '00').slice(0, 2));
  if (!Number.isFinite(cents) || cents < 0) {
    throw new Error(`${label} must be zero or positive`);
  }
  return negative ? -cents : cents;
}

function parseBool(raw: string): boolean | null {
  const v = raw.trim().toLowerCase();
  if (!v) return null;
  if (['y', 'yes', 'true', '1'].includes(v)) return true;
  if (['n', 'no', 'false', '0'].includes(v)) return false;
  return null;
}

export function parsePriceBookCsv(csvText: string): {
  rows: PriceCsvRow[];
  errors: PriceCsvRowError[];
} {
  const lines = csvText
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('#'));

  if (!lines.length) {
    return { rows: [], errors: [{ rowNumber: 1, message: 'CSV is empty' }] };
  }

  const headerCells = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const required = ['name', 'price'];
  for (const key of required) {
    if (!headerCells.includes(key)) {
      return {
        rows: [],
        errors: [{ rowNumber: 1, message: `Missing required column: ${key}` }],
      };
    }
  }

  const col = (name: string) => headerCells.indexOf(name);
  const rows: PriceCsvRow[] = [];
  const errors: PriceCsvRowError[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const rowNumber = i + 1;
    const cells = parseCsvLine(lines[i]);
    try {
      const name = cells[col('name')] ?? '';
      if (!name.trim()) {
        errors.push({ rowNumber, message: 'Name is required' });
        continue;
      }
      const priceRaw = cells[col('price')] ?? '';
      const unitPriceCents = parseMoneyToCents(priceRaw, 'price');
      if (unitPriceCents === null) {
        errors.push({ rowNumber, message: 'Price is required' });
        continue;
      }

      const kindRaw = (cells[col('kind')] ?? 'service').toLowerCase();
      const kind = KIND_ALIASES[kindRaw] ?? null;
      if (!kind) {
        errors.push({ rowNumber, message: `Unknown kind: ${kindRaw}` });
        continue;
      }

      let unitCostCents: number | undefined;
      const costCol = col('cost');
      if (costCol >= 0 && cells[costCol]) {
        const parsed = parseMoneyToCents(cells[costCol], 'cost');
        if (parsed !== null) unitCostCents = parsed;
      }

      const taxableCol = col('taxable');
      let taxable = true;
      if (taxableCol >= 0 && cells[taxableCol]) {
        const parsed = parseBool(cells[taxableCol]);
        if (parsed === null) {
          errors.push({ rowNumber, message: 'Taxable must be yes/no' });
          continue;
        }
        taxable = parsed;
      }

      rows.push({
        rowNumber,
        code: cells[col('code')] || undefined,
        name: name.trim(),
        description: cells[col('description')] || undefined,
        category: cells[col('category')] || undefined,
        kind,
        unitCostCents,
        unitPriceCents,
        taxable,
      });
    } catch (err) {
      errors.push({
        rowNumber,
        message: err instanceof Error ? err.message : 'Invalid row',
      });
    }
  }

  return { rows, errors };
}

export function serializePriceBookCsv(
  items: {
    code?: string | null;
    name: string;
    description?: string | null;
    category?: string | null;
    kind: string;
    unitCostCents?: number | null;
    unitPriceCents: number;
    taxable: boolean;
  }[],
): string {
  const header =
    'code,name,description,category,kind,cost,price,taxable';
  const lines = items.map((item) => {
    const esc = (v: string) => {
      if (/[",\n]/.test(v)) return `"${v.replace(/"/g, '""')}"`;
      return v;
    };
    const cost =
      item.unitCostCents != null ? (item.unitCostCents / 100).toFixed(2) : '';
    const price = (item.unitPriceCents / 100).toFixed(2);
    return [
      esc(item.code ?? ''),
      esc(item.name),
      esc(item.description ?? ''),
      esc(item.category ?? ''),
      esc(String(item.kind).toLowerCase()),
      cost,
      price,
      item.taxable ? 'yes' : 'no',
    ].join(',');
  });
  return [header, ...lines].join('\n');
}