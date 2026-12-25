import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { PriceItemsManager, type PriceItemRow } from '../components/PriceItemsManager';

export const dynamic = 'force-dynamic';

export default async function OfficePriceItemsPage() {
  let items: PriceItemRow[] = [];
  let loadError: string | null = null;

  try {
    items = await suiteJsonServer<PriceItemRow[]>('price-items');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load price items.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Price book</h2>
      <p className="mt-1 text-sm text-slate-400">Parts, labor, and flat-rate tasks for your company. Import or edit CSV with preview.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <PriceItemsManager initialItems={items} />
      )}
    </div>
  );
}