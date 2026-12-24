import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { personName } from '@/lib/office-format';
import { officeLeadStatusLabel } from '@/lib/office-job-status-labels';
import { ConvertLeadForm } from '../components/ConvertLeadForm';
import { CreateLeadForm } from '../components/CreateLeadForm';

export const dynamic = 'force-dynamic';

type LeadRow = {
  id: string;
  status: string;
  source?: string | null;
  summary?: string | null;
  createdAt?: string;
  customer?: {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
    email?: string | null;
    city?: string | null;
  } | null;
};

export default async function OfficeLeadsPage() {
  let leads: LeadRow[] = [];
  let loadError: string | null = null;

  try {
    leads = await suiteJsonServer<LeadRow[]>('leads');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load leads.';
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Leads</h2>
      <p className="mt-1 text-sm text-slate-400">Revenue leads ready to convert into HVAC customers and jobs.</p>
      <CreateLeadForm />

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <ul className="mt-6 space-y-3">
          {leads.length === 0 ? (
            <li className="wise-panel p-6 text-sm text-slate-400">No leads in the inbox.</li>
          ) : (
            leads.map((lead) => {
              const name = lead.customer ? personName(lead.customer) : '—';
              return (
                <li key={lead.id} className="wise-panel p-5">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-medium text-white">{name}</p>
                        <span className="rounded-full bg-white/10 px-2 py-0.5 text-xs text-slate-300">
                          {officeLeadStatusLabel(String(lead.status ?? ''))}
                        </span>
                      </div>
                      <p className="mt-1 text-sm text-slate-400">
                        {[lead.source, lead.summary].filter(Boolean).join(' · ') || '—'}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        {[lead.customer?.phone, lead.customer?.email, lead.customer?.city]
                          .filter(Boolean)
                          .join(' · ') || '—'}
                      </p>
                    </div>
                    {lead.status !== 'WON' ? (
                      <ConvertLeadForm
                        leadId={lead.id}
                        defaultPhone={lead.customer?.phone ?? undefined}
                        defaultFirst={lead.customer?.firstName}
                        defaultLast={lead.customer?.lastName}
                      />
                    ) : null}
                  </div>
                </li>
              );
            })
          )}
        </ul>
      )}
    </div>
  );
}