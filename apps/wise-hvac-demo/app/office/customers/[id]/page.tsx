import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';

export const dynamic = 'force-dynamic';

type CustomerDetail = {
  id: string;
  firstName?: string;
  lastName?: string;
  companyName?: string | null;
  phone?: string | null;
  email?: string | null;
  notes?: string | null;
  locations?: {
    id: string;
    address1?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    accessNotes?: string | null;
    equipment?: {
      id: string;
      manufacturer?: string;
      model?: string;
      serial?: string;
    }[];
  }[];
};

export default async function OfficeCustomerDetailPage({ params }: { params: { id: string } }) {
  let customer: CustomerDetail | null = null;
  try {
    customer = await suiteJsonServer<CustomerDetail>(`customers/${params.id}`);
  } catch (error) {
    if (error instanceof SuiteApiError && error.status === 404) notFound();
    throw error;
  }

  const name =
    [customer.firstName, customer.lastName].filter(Boolean).join(' ') ||
    customer.companyName ||
    'DEMO customer';

  return (
    <div>
      <Link href="/office/customers" className="text-sm text-cyan-200/80 hover:text-cyan-100">
        ← Customers
      </Link>
      <h2 className="mt-4 text-2xl font-semibold text-white">{name}</h2>
      <p className="text-sm text-slate-400">DEMO profile — not a real person.</p>

      <div className="wise-panel mt-6 space-y-2 p-6 text-sm text-slate-300">
        <p>
          <span className="text-slate-500">Phone:</span> {customer.phone ?? 'DEMO'}
        </p>
        <p>
          <span className="text-slate-500">Email:</span> {customer.email ?? 'DEMO'}
        </p>
        {customer.notes ? (
          <p className="pt-2 text-slate-400">{customer.notes}</p>
        ) : null}
      </div>

      <h3 className="mt-8 text-lg font-semibold text-white">Locations & equipment</h3>
      <div className="mt-4 space-y-4">
        {(customer.locations ?? []).length === 0 ? (
          <p className="text-sm text-slate-400">DEMO — No locations on file.</p>
        ) : (
          customer.locations?.map((loc) => (
            <div key={loc.id} className="wise-panel p-5">
              <p className="font-medium text-white">
                {[loc.address1, loc.city, loc.state, loc.postalCode].filter(Boolean).join(', ')}
              </p>
              {loc.accessNotes ? <p className="mt-1 text-sm text-slate-400">{loc.accessNotes}</p> : null}
              <ul className="mt-4 space-y-2">
                {(loc.equipment ?? []).map((eq) => (
                  <li key={eq.id}>
                    <Link
                      href={`/office/equipment/${eq.id}`}
                      className="text-sm text-cyan-200 hover:underline"
                    >
                      {eq.manufacturer ?? 'DEMO'} {eq.model ?? ''} · SN {eq.serial ?? '—'}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))
        )}
      </div>
    </div>
  );
}