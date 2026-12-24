import { getWise2AccessToken } from './session';
import type { FieldJob, JobStatus } from './field-data';
import { hydrateFieldJobs, listFieldJobs, updateFieldJob } from './field-data';
import { createDemoFieldJobs } from './demo-field-jobs';
import { mapApiStatusToWeb, mapWebStatusToApi } from './fieldtech-mapper';
import {
  getLegacyFieldTechJob,
  listLegacyFieldTechJobs,
  mergeFieldJobLists,
  patchLegacyFieldTechJob,
} from './legacy-fieldtech-jobs';
import {
  getSuiteFieldJob,
  listSuiteFieldJobs,
  patchSuiteFieldJob,
} from './suite-field-jobs';

function isDemoMode(): boolean {
  return process.env.WISE_HVAC_DEMO_MODE === 'true';
}

function ensureDemoJobsSeeded(): void {
  if (!isDemoMode() || listFieldJobs().length > 0) return;
  hydrateFieldJobs(createDemoFieldJobs());
}

async function requireWise2AccessToken(): Promise<string | null> {
  return getWise2AccessToken();
}

export async function getJobForSession(id: string): Promise<{ job: FieldJob | null; status: number; error?: string }> {
  if (isDemoMode()) {
    ensureDemoJobsSeeded();
    const job = listFieldJobs().find((item) => item.id === id) ?? null;
    return job
      ? { job, status: 200 }
      : { job: null, status: 404, error: 'Job not found' };
  }

  const accessToken = await requireWise2AccessToken();
  if (!accessToken) {
    return { job: null, status: 401, error: 'Unauthorized' };
  }

  try {
    const job = (await getSuiteFieldJob(accessToken, id)) ?? (await getLegacyFieldTechJob(accessToken, id));
    return job
      ? { job, status: 200 }
      : { job: null, status: 404, error: 'Job not found' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Job not found';
    return { job: null, status: 502, error: message };
  }
}

export async function listJobsForSession(): Promise<{ jobs: FieldJob[]; status: number; error?: string }> {
  if (isDemoMode()) {
    ensureDemoJobsSeeded();
    return { jobs: listFieldJobs(), status: 200 };
  }

  const accessToken = await requireWise2AccessToken();
  if (!accessToken) {
    return { jobs: [], status: 401, error: 'Unauthorized' };
  }

  try {
    const { jobs: suiteJobs, rows } = await listSuiteFieldJobs(accessToken);
    const legacyJobs = await listLegacyFieldTechJobs(accessToken);
    const jobs = mergeFieldJobLists(suiteJobs, legacyJobs, rows);
    return { jobs, status: 200 };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Could not load assigned jobs from WISE².';
    return { jobs: [], status: 502, error: message };
  }
}

export async function patchJobForSession(
  id: string,
  updates: { status?: JobStatus; notes?: string },
): Promise<{ job: FieldJob | null; status: number; error?: string }> {
  if (isDemoMode()) {
    const job = updateFieldJob(id, updates);
    return job
      ? { job, status: 200 }
      : { job: null, status: 404, error: 'Job not found' };
  }

  const accessToken = await requireWise2AccessToken();
  if (!accessToken) {
    return { job: null, status: 401, error: 'Unauthorized' };
  }

  try {
    const suiteJob = await patchSuiteFieldJob(accessToken, id, updates);
    if (suiteJob) {
      return { job: suiteJob, status: 200 };
    }
    const legacyJob = await patchLegacyFieldTechJob(accessToken, id, updates);
    return legacyJob
      ? { job: legacyJob, status: 200 }
      : { job: null, status: 404, error: 'Job not found' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Update failed';
    return { job: null, status: 502, error: message };
  }
}

export { mapApiStatusToWeb, mapWebStatusToApi };