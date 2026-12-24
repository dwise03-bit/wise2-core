import Link from 'next/link';
import { notFound } from 'next/navigation';
import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';

export const dynamic = 'force-dynamic';

type EquipmentRow = {
  id: string;
  equipmentType?: string;
  manufacturer?: string;
  model?: string;
  serial?: string;
  refrigerant?: string;
  nominalTons?: number | null;
  voltage?: string;
  phase?: string;
  notes?: string | null;
};

type CustomerDetail = {
  id: string;
  firstName?: string;
  lastName?: string;
  locations?: {
    id: string;
    address1?: string;
    city?: string;
    equipment?: EquipmentRow[];
  }[];
};

export default async function OfficeEquipmentPage({ params }: { params: { id: string } }) {
  let match:
    | {
        customerId: string;
        customerName: string;
        locationLabel: string;
        equipment: EquipmentRow;
      }
    | undefined;

  try {
    const customers = await suiteJsonServer<{ id: string }[]>('customers');
    for (const row of customers.slice(0, 50)) {
      const detail = await suiteJsonServer<CustomerDetail>(`customers/${row.id}`);
      for (const loc of detail.locations ?? []) {
        const equipment = loc.equipment?.find((eq) => eq.id === params.id);
        if (equipment) {
          match = {
            customerId: detail.id,
            customerName:
              [detail.firstName, detail.lastName].filter(Boolean).join(' ') || 'DEMO customer',
            locationLabel: [loc.address1, loc.city].filter(Boolean).join(', ') || 'DEMO location',
            equipment,
          };
          break;
        }
      }
      if (match) break;
    }
  } catch (error) {
    if (error instanceof SuiteApiError && error.status === 404) notFound();
    throw error;
  }

  if (!match) notFound();

  const { equipment } = match;

  return (
    <div>
      <p className="text-sm text-slate-400">
        <Link href={`/office/customers/${match.customerId}`} className="text-cyan-200 hover:underline">
          {match.customerName}
        </Link>
        {' · '}
        {match.locationLabel}
      </p>
      <h2 className="mt-2 text-2xl font-semibold text-white">
        {equipment.manufacturer ?? 'DEMO'} {equipment.model ?? ''}
      </h2>
      <p className="text-sm text-amber-200/80">Simulated asset record</p>

      <dl className="wise-panel mt-6 grid gap-4 p-6 text-sm sm:grid-cols-2">
        <div>
          <dt className="text-slate-500">Type</dt>
          <dd className="text-white">{equipment.equipmentType ?? 'DEMO'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Serial</dt>
          <dd className="text-white">{equipment.serial ?? 'DEMO-SN'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Refrigerant</dt>
          <dd className="text-white">{equipment.refrigerant ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Nominal tons</dt>
          <dd className="text-white">{equipment.nominalTons ?? '—'}</dd>
        </div>
        <div>
          <dt className="text-slate-500">Electrical</dt>
          <dd className="text-white">
            {[equipment.voltage, equipment.phase].filter(Boolean).join(' / ') || '—'}
          </dd>
        </div>
        {equipment.notes ? (
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Notes</dt>
            <dd className="text-slate-300">{equipment.notes}</dd>
          </div>
        ) : null}
      </dl>
    </div>
  );
}