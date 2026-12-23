import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';

export const dynamic = 'force-dynamic';

type Settings = {
  displayName?: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
  invoicePrefix?: string | null;
  taxRateBps?: number;
  paymentTermsText?: string | null;
};

export default async function OfficeSettingsPage() {
  let settings: Settings | null = null;
  let loadError: string | null = null;

  try {
    settings = await suiteJsonServer<Settings>('settings');
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load settings.';
  }

  const taxPercent =
    typeof settings?.taxRateBps === 'number' ? (settings.taxRateBps / 100).toFixed(2) : '—';

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Settings</h2>
      <p className="mt-1 text-sm text-slate-400">DEMO company profile for the HVAC suite tenant.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <dl className="wise-panel mt-6 grid gap-4 p-6 text-sm sm:grid-cols-2">
          <SettingsRow label="Display name" value={settings?.displayName ?? 'DEMO'} />
          <SettingsRow label="Phone" value={settings?.phone ?? 'DEMO'} />
          <SettingsRow label="Email" value={settings?.email ?? 'DEMO'} />
          <SettingsRow label="Invoice prefix" value={settings?.invoicePrefix ?? 'DEMO'} />
          <SettingsRow label="Tax rate" value={`${taxPercent}%`} />
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Address</dt>
            <dd className="mt-1 text-slate-200">{settings?.address ?? 'DEMO address'}</dd>
          </div>
          <div className="sm:col-span-2">
            <dt className="text-slate-500">Payment terms</dt>
            <dd className="mt-1 text-slate-300">{settings?.paymentTermsText ?? 'DEMO terms'}</dd>
          </div>
        </dl>
      )}
    </div>
  );
}

function SettingsRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-slate-500">{label}</dt>
      <dd className="mt-1 text-white">{value}</dd>
    </div>
  );
}