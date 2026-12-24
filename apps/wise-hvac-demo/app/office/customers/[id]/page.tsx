import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { orDash, personName } from '@/lib/office-format';
import {
  CreateEquipmentForm,
  CreateLocationForm,
  EditCustomerForm,
} from '../../components/CustomerForms';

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

  const name = personName(customer);

  return (
    <div>
      <Link href="/office/customers" className="text-sm text-cyan-200/80 hover:text-cyan-100">
        ← Customers
      </Link>
      <h2 className="mt-4 text-2xl font-semibold text-white">{name}</h2>

      <EditCustomerForm customerId={customer.id} initial={customer} />

      <h3 className="mt-8 text-lg font-semibold text-white">Locations & equipment</h3>
      <div className="mt-4 space-y-4">
        {(customer.locations ?? []).length === 0 ? (
          <p className="text-sm text-slate-400">No service locations on file.</p>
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
                      {orDash(eq.manufacturer)} {orDash(eq.model)} · SN {orDash(eq.serial)}
                    </Link>
                  </li>
                ))}
              </ul>
              <CreateEquipmentForm locationId={loc.id} />
            </div>
          ))
        )}
        <CreateLocationForm customerId={customer.id} />
      </div>
    </div>
  );
}