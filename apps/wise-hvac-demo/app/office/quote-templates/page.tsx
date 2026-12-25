import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import {
  QuoteTemplatesManager,
  type QuoteTemplateRow,
} from '../components/QuoteTemplatesManager';

export const dynamic = 'force-dynamic';

type PriceItem = { id: string; name: string; unitPriceCents: number };

export default async function OfficeQuoteTemplatesPage() {
  let templates: QuoteTemplateRow[] = [];
  let priceItems: PriceItem[] = [];
  let loadError: string | null = null;

  try {
    [templates, priceItems] = await Promise.all([
      suiteJsonServer<QuoteTemplateRow[]>('quote-templates'),
      suiteJsonServer<PriceItem[]>('price-items'),
    ]);
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load quote templates.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Quote templates</h2>
      <p className="mt-1 text-sm text-slate-400">
        Reusable good, better, and best tiers from your price book. Applying a template copies prices into the quote.
      </p>
      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <QuoteTemplatesManager initialTemplates={templates} priceItems={priceItems} />
      )}
    </div>
  );
}