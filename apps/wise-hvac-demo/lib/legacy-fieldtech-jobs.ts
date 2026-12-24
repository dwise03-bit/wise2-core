import type { FieldJob } from './field-data';
import { mapApiJobToField } from './fieldtech-mapper';
import { wise2Fetch } from './wise2-api';

type ApiJob = Parameters<typeof mapApiJobToField>[0];

type SuiteJobRow = {
  id: string;
  legacyFieldTechJobId?: string | null;
};

async function fetchLegacyApiJobs(accessToken: string): Promise<ApiJob[]> {
  const response = await wise2Fetch('v1/fieldtech/jobs', accessToken);
  if (response.status === 401 || response.status === 404) return [];
  if (!response.ok) return [];
  const rows = (await response.json()) as ApiJob[];
  return Array.isArray(rows) ? rows : [];
}

export async function listLegacyFieldTechJobs(accessToken: string): Promise<FieldJob[]> {
  const apiJobs = await fetchLegacyApiJobs(accessToken);
  return apiJobs.map((job) => mapApiJobToField(job));
}

export async function getLegacyFieldTechJob(
  accessToken: string,
  id: string,
): Promise<FieldJob | null> {
  const response = await wise2Fetch(`v1/fieldtech/jobs/${id}`, accessToken);
  if (response.status === 404) return null;
  if (!response.ok) return null;
  return mapApiJobToField((await response.json()) as ApiJob);
}

export async function patchLegacyFieldTechJob(
  accessToken: string,
  id: string,
  updates: { status?: string; notes?: string },
): Promise<FieldJob | null> {
  const response = await wise2Fetch(`v1/fieldtech/jobs/${id}`, accessToken, {
    method: 'PATCH',
    body: JSON.stringify(updates),
  });
  if (response.status === 404) return null;
  if (!response.ok) return null;
  return mapApiJobToField((await response.json()) as ApiJob);
}

/** Hide legacy v1 jobs that were migrated into hvac-suite rows. */
export function mergeFieldJobLists(suiteJobs: FieldJob[], legacyJobs: FieldJob[], suiteRows: SuiteJobRow[]) {
  const migratedLegacyIds = new Set(
    suiteRows.map((row) => row.legacyFieldTechJobId).filter((id): id is string => Boolean(id)),
  );
  const suiteIds = new Set(suiteJobs.map((job) => job.id));
  const legacyOnly = legacyJobs.filter(
    (job) => !migratedLegacyIds.has(job.id) && !suiteIds.has(job.id),
  );
  return [...suiteJobs, ...legacyOnly];
}