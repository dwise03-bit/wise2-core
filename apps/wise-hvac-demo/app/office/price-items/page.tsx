import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';

export const dynamic = 'force-dynamic';

type PriceItem = {
  id: string;
  sku?: string | null;
  name: string;
  category?: string | null;
  unitPriceCents: number;
  active?: boolean;
};

function money(cents: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
}

export default async function OfficePriceItemsPage() {
  let items: PriceItem[] = [];
  let loadError: string | null = null;

  try {
    items = await suiteJsonServer<PriceItem[]>('price-items');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load price items.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Price items</h2>
      <p className="mt-1 text-sm text-slate-400">DEMO catalog for quotes and invoices.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <div className="wise-panel mt-6 overflow-hidden">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-white/10 bg-white/5 text-slate-300">
              <tr>
                <th className="px-4 py-3">SKU</th>
                <th className="px-4 py-3">Name</th>
                <th className="px-4 py-3">Category</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3">Active</th>
              </tr>
            </thead>
            <tbody>
              {items.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-slate-400">
                    DEMO — No price items yet.
                  </td>
                </tr>
              ) : (
                items.map((item) => (
                  <tr key={item.id} className="border-b border-white/5">
                    <td className="px-4 py-3 text-slate-400">{item.sku ?? '—'}</td>
                    <td className="px-4 py-3 text-white">{item.name}</td>
                    <td className="px-4 py-3 text-slate-300">{item.category ?? 'DEMO'}</td>
                    <td className="px-4 py-3 text-cyan-100">{money(item.unitPriceCents)}</td>
                    <td className="px-4 py-3 text-slate-400">{item.active === false ? 'No' : 'Yes'}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}