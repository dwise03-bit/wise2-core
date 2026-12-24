import type { FieldJob, JobStatus } from './field-data';
import { mapEquipmentToField } from './fieldtech-mapper';
import { wise2Fetch } from './wise2-api';

type SuiteJobRow = {
  id: string;
  jobNumber?: number;
  legacyFieldTechJobId?: string | null;
  assignedUserId?: string | null;
  scheduledStart: string;
  complaint: string;
  status: string;
  priority?: string;
  techNotes?: string | null;
  officeNotes?: string | null;
  updatedAt: string;
  customer?: {
    firstName?: string;
    lastName?: string;
    phone?: string | null;
    email?: string | null;
  } | null;
  location?: {
    address1?: string;
    city?: string;
    state?: string;
    postalCode?: string;
    accessNotes?: string | null;
  } | null;
  equipment?: {
    id: string;
    manufacturer?: string;
    model?: string;
    serial?: string;
    nominalTons?: number | null;
    refrigerant?: string;
    voltage?: string;
    phase?: string;
    equipmentType?: string;
    oemTargetSuperheatF?: number | null;
    oemTargetSubcoolF?: number | null;
  } | null;
};

const SUITE_STATUS_TO_WEB: Record<string, JobStatus> = {
  SCHEDULED: 'DISPATCHED',
  DISPATCHED: 'DISPATCHED',
  EN_ROUTE: 'EN_ROUTE',
  ON_SITE: 'ON_SITE',
  DIAGNOSING: 'IN_PROGRESS',
  QUOTED: 'AWAITING_APPROVAL',
  APPROVED: 'AWAITING_APPROVAL',
  IN_REPAIR: 'IN_PROGRESS',
  COMPLETED: 'COMPLETED',
  INVOICED: 'COMPLETED',
  PAID: 'COMPLETED',
  CANCELLED: 'COMPLETED',
};

function suiteStatusToWeb(status: string): JobStatus {
  return SUITE_STATUS_TO_WEB[status] ?? 'DISPATCHED';
}

const WEB_TO_SUITE_STATUS: Record<JobStatus, string> = {
  DISPATCHED: 'DISPATCHED',
  EN_ROUTE: 'EN_ROUTE',
  ON_SITE: 'ON_SITE',
  IN_PROGRESS: 'DIAGNOSING',
  AWAITING_APPROVAL: 'QUOTED',
  COMPLETED: 'COMPLETED',
};

function formatAddress(location: SuiteJobRow['location'], demoFallback: boolean): string {
  if (!location) return demoFallback ? 'Address pending' : '—';
  const parts = [
    location.address1,
    [location.city, location.state, location.postalCode].filter(Boolean).join(', '),
  ].filter(Boolean);
  const joined = parts.join(', ');
  return joined || (demoFallback ? 'Address pending' : '—');
}

function mapSuiteEquipment(
  equipment: SuiteJobRow['equipment'],
): Parameters<typeof mapEquipmentToField>[0] | null {
  if (!equipment) return null;
  return {
    id: equipment.id,
    manufacturer: equipment.manufacturer ?? 'Unknown',
    model: equipment.model ?? 'Unknown',
    serial: equipment.serial ?? 'Unknown',
    tonnage: equipment.nominalTons ?? null,
    refrigerant: equipment.refrigerant,
    voltage: equipment.voltage,
    phase: equipment.phase,
    equipmentType: equipment.equipmentType,
    oemTargetSuperheatF: equipment.oemTargetSuperheatF ?? null,
    oemTargetSubcoolF: equipment.oemTargetSubcoolF ?? null,
    location: undefined,
  };
}

export function mapSuiteJobToField(job: SuiteJobRow, opts?: { demoLabels?: boolean }): FieldJob {
  const demoLabels = opts?.demoLabels ?? process.env.WISE_HVAC_DEMO_MODE === 'true';
  const customer = job.customer;
  const customerName = customer
  ? `${customer.firstName ?? ''} ${customer.lastName ?? ''}`.trim() || (demoLabels ? 'Demo customer' : 'Customer')
    : demoLabels ? 'Demo customer' : 'Customer';

  return {
    id: job.id,
    jobNumber: job.jobNumber,
    technicianId: job.assignedUserId ?? '',
    customerName,
    customerPhone: customer?.phone ?? '',
    customerEmail: customer?.email ?? '',
    address: formatAddress(job.location, demoLabels),
    appointmentAt: job.scheduledStart,
    complaint: job.complaint ?? '',
    status: suiteStatusToWeb(job.status),
    priority: job.priority === 'HIGH' || job.priority === 'EMERGENCY' ? 'HIGH' : 'NORMAL',
    notes: job.techNotes ?? '',
    accessNotes: job.location?.accessNotes ?? '',
    dispatchNotes: job.officeNotes ?? undefined,
    equipment: mapEquipmentToField(mapSuiteEquipment(job.equipment)),
    serviceHistory: [],
    updatedAt: job.updatedAt,
  };
}

export async function listSuiteFieldJobs(
  accessToken: string,
): Promise<{ jobs: FieldJob[]; rows: SuiteJobRow[] }> {
  const response = await wise2Fetch('hvac-suite/jobs', accessToken);
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(detail || `Could not load HVAC suite jobs (${response.status})`);
  }
  const rows = (await response.json()) as SuiteJobRow[];
  return { jobs: rows.map((row) => mapSuiteJobToField(row)), rows };
}

export async function getSuiteFieldJob(accessToken: string, id: string): Promise<FieldJob | null> {
  const response = await wise2Fetch(`hvac-suite/jobs/${id}`, accessToken);
  if (response.status === 404) return null;
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(detail || `Could not load job (${response.status})`);
  }
  return mapSuiteJobToField((await response.json()) as SuiteJobRow);
}

export async function patchSuiteFieldJob(
  accessToken: string,
  id: string,
  updates: { status?: JobStatus; notes?: string },
): Promise<FieldJob | null> {
  if (updates.status === 'COMPLETED') {
    await wise2Fetch(`hvac-suite/jobs/${id}`, accessToken, {
      method: 'PATCH',
      body: JSON.stringify({ status: 'IN_REPAIR' }),
    }).catch(() => undefined);
  }

  const body: { status?: string; techNotes?: string } = {};
  if (updates.status) body.status = WEB_TO_SUITE_STATUS[updates.status] ?? 'DISPATCHED';
  if (typeof updates.notes === 'string') body.techNotes = updates.notes;

  const response = await wise2Fetch(`hvac-suite/jobs/${id}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(body),
  });
  if (response.status === 404) return null;
  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    throw new Error(detail || `Update could not be saved (${response.status})`);
  }
  return mapSuiteJobToField((await response.json()) as SuiteJobRow);
}