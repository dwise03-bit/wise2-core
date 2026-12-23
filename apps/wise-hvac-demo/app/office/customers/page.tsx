import Link from 'next/link';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';

export const dynamic = 'force-dynamic';

type CustomerRow = {
  id: string;
  firstName?: string;
  lastName?: string;
  companyName?: string | null;
  phone?: string | null;
  email?: string | null;
  tags?: string[];
};

export default async function OfficeCustomersPage() {
  let customers: CustomerRow[] = [];
  let loadError: string | null = null;

  try {
    customers = await suiteJsonServer<CustomerRow[]>('customers');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load customers.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Customers</h2>
      <p className="mt-1 text-sm text-slate-400">DEMO directory — fictional contacts only.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {customers.length === 0 ? (
            <li className="wise-panel p-6 text-sm text-slate-400">DEMO — No customers in suite yet.</li>
          ) : (
            customers.map((customer) => {
              const name =
                [customer.firstName, customer.lastName].filter(Boolean).join(' ') ||
                customer.companyName ||
                'DEMO customer';
              return (
                <li key={customer.id}>
                  <Link
                    href={`/office/customers/${customer.id}`}
                    className="wise-panel block p-5 transition hover:ring-1 hover:ring-cyan-400/30"
                  >
                    <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-medium text-white">{name}</p>
                        <p className="text-sm text-slate-400">
                          {[customer.phone, customer.email].filter(Boolean).join(' · ') || 'DEMO contact'}
                        </p>
                      </div>
                      {customer.tags?.length ? (
                        <p className="text-xs uppercase tracking-wide text-amber-200/80">
                          {customer.tags.join(', ')}
                        </p>
                      ) : null}
                    </div>
                  </Link>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}