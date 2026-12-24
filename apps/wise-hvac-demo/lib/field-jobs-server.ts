import { getWise2AccessToken } from './session';
import type { FieldJob, JobStatus } from './field-data';
import { listFieldJobs, updateFieldJob } from './field-data';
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

async function requireWise2AccessToken(): Promise<string | null> {
  return getWise2AccessToken();
}

export async function getJobForSession(id: string): Promise<{ job: FieldJob | null; status: number; error?: string }> {
  if (isDemoMode()) {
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
    let job = await patchSuiteFieldJob(accessToken, id, updates);
    if (!job && updates.status) {
      job = await patchLegacyFieldTechJob(accessToken, id, {
        status: mapWebStatusToApi(updates.status),
        notes: updates.notes,
      });
    } else if (!job) {
      job = await patchLegacyFieldTechJob(accessToken, id, { notes: updates.notes });
    }
    return job
      ? { job, status: 200 }
      : { job: null, status: 404, error: 'Job not found' };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Update could not be saved.';
    return { job: null, status: 502, error: message };
  }
}

export function mapApiJobStatus(status: string): JobStatus {
  return mapApiStatusToWeb(status);
}
