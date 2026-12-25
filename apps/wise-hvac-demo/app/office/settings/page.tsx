import { SuiteApiError, suiteJsonServer } from '@/lib/suite-api-server';
import { orDash } from '@/lib/office-format';
import { OfficeSettingsForm, type OfficeSettingsValues } from '../components/OfficeSettingsForm';

export const dynamic = 'force-dynamic';

type Settings = OfficeSettingsValues & {
  email?: string | null;
  invoicePrefix?: string | null;
};

type SuiteMe = {
  userId: string;
  tenantId: string;
  role: string;
  canEditSettings?: boolean;
  isOfficeRole?: boolean;
};

export default async function OfficeSettingsPage() {
  let settings: Settings | null = null;
  let loadError: string | null = null;
  let canEdit = false;

  try {
    const [loadedSettings, me] = await Promise.all([
      suiteJsonServer<Settings>('settings'),
      suiteJsonServer<SuiteMe>('me'),
    ]);
    settings = loadedSettings;
    canEdit = Boolean(
      me?.canEditSettings || me?.role === 'OWNER' || me?.role === 'ADMIN',
    );
  } catch (error) {
    loadError = error instanceof SuiteApiError ? error.message : 'Could not load settings.';
  }

  const taxPercent =
    typeof settings?.taxRateBps === 'number' ? (settings.taxRateBps / 100).toFixed(2) : '—';

  return (
    <div>
      <h2 className="text-2xl font-semibold text-white">Settings</h2>
      <p className="mt-1 text-sm text-slate-400">Company profile and billing defaults.</p>

      {loadError ? (
        <p className="wise-panel mt-6 p-6 text-sm text-rose-300">{loadError}</p>
      ) : (
        <>
          <dl className="wise-panel mt-6 grid gap-4 p-6 text-sm sm:grid-cols-2">
            <SettingsRow label="Display name" value={orDash(settings?.displayName)} />
            <SettingsRow label="Phone" value={orDash(settings?.phone)} />
            <SettingsRow label="Email" value={orDash(settings?.email)} />
            <SettingsRow label="License" value={orDash((settings as { licenseNumber?: string })?.licenseNumber)} />
            <SettingsRow label="Invoice prefix" value={orDash(settings?.invoicePrefix)} />
            <SettingsRow label="Tax rate" value={`${taxPercent}%`} />
            <SettingsRow label="Time zone" value={orDash(settings?.timeZone)} />
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Address</dt>
              <dd className="mt-1 text-slate-200">{orDash(settings?.address)}</dd>
            </div>
            <div className="sm:col-span-2">
              <dt className="text-slate-500">Payment terms</dt>
              <dd className="mt-1 text-slate-300">{orDash(settings?.paymentTermsText)}</dd>
            </div>
          </dl>
          {settings ? <OfficeSettingsForm initial={settings} canEdit={canEdit} /> : null}
        </>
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
