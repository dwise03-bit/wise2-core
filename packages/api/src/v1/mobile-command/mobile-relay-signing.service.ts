import { Injectable, Logger } from '@nestjs/common';
import { MobileControlRelayClient } from './mobile-control-relay.client';

type SigningKey = { keyId: string; secret: string };

@Injectable()
export class MobileRelaySigningService {
  private readonly logger = new Logger(MobileRelaySigningService.name);
  private protocol: Promise<typeof import('@wise2/ops-protocol')> | null = null;

  constructor(private readonly relay: MobileControlRelayClient) {}

  private loadProtocol(): Promise<typeof import('@wise2/ops-protocol')> {
    if (!this.protocol) {
      this.protocol = import('@wise2/ops-protocol');
    }
    return this.protocol;
  }

  parseSigningKey(): SigningKey | undefined {
    const raw = process.env.WISE2_OPS_SIGNING_KEY ?? '';
    const sep = raw.indexOf(':');
    if (sep <= 0) return undefined;
    const keyId = raw.slice(0, sep).trim();
    const secret = raw.slice(sep + 1).trim();
    if (!keyId || secret.length < 32) return undefined;
    return { keyId, secret };
  }

  async submitSignedJob(input: {
    userId: string;
    displayName: string;
    role: string;
    target: string;
    environment: string;
    actionProfile: string;
    args: Record<string, string>;
    confirmations?: Array<{ sequence: number; environmentEcho?: string; confirmedAt: string }>;
  }): Promise<{ ok: boolean; jobId?: string; code?: string; message?: string; body?: unknown }> {
    const signingKey = this.parseSigningKey();
    if (!signingKey) {
      return { ok: false, code: 'SIGNING_KEY_MISSING', message: 'WISE2_OPS_SIGNING_KEY is not configured' };
    }
    if (!this.relay.configured) {
      return { ok: false, code: 'RELAY_NOT_CONFIGURED', message: 'CONTROL_RELAY_URL is not configured' };
    }

    try {
      const api = await this.loadProtocol();
      const profile = api.findProfile(input.actionProfile);
      if (!profile) {
        return { ok: false, code: 'PROFILE_UNKNOWN', message: `Unknown action profile: ${input.actionProfile}` };
      }

      const now = new Date();
      const expiresAt = new Date(now.getTime() + 10 * 60 * 1000);
      const actor = {
        id: input.userId,
        displayName: input.displayName,
        role: mapJwtRoleToOpsRole(input.role),
      };

      const job = {
        jobId: api.newJobId(now),
        actor,
        target: input.target,
        environment: input.environment as 'production' | 'staging' | 'development',
        actionProfile: input.actionProfile,
        args: input.args,
        nonce: api.newNonce(),
        issuedAt: now.toISOString(),
        expiresAt: expiresAt.toISOString(),
        idempotencyKey: api.idempotencyKeyFor({
          actorId: actor.id,
          target: input.target,
          actionProfile: input.actionProfile,
          args: input.args,
          window: now.toISOString().slice(0, 16),
        }),
      };

      const signedJob = api.sign(job, signingKey);
      const confirmations = (input.confirmations ?? []).map((c) =>
        api.sign(
          {
            jobId: job.jobId,
            confirmedBy: actor,
            confirmedAt: c.confirmedAt,
            environmentEcho: c.environmentEcho ?? input.environment,
            sequence: c.sequence,
          },
          signingKey,
        ),
      );

      const result = await this.relay.submitJob({ job: signedJob, confirmations });
      if (!result.ok) {
        return {
          ok: false,
          code: result.error?.code ?? 'RELAY_REJECTED',
          message: result.error?.message ?? 'Relay rejected job',
          jobId: result.jobId,
        };
      }
      return { ok: true, jobId: result.jobId ?? job.jobId, body: result.data };
    } catch (error) {
      this.logger.error(`Signed job submit failed: ${error instanceof Error ? error.message : error}`);
      return { ok: false, code: 'SIGN_SUBMIT_FAILED', message: 'Failed to sign or submit relay job' };
    }
  }
}

function mapJwtRoleToOpsRole(role: string): 'viewer' | 'operator' | 'owner' {
  const r = (role ?? '').toUpperCase();
  if (['FOUNDER', 'ADMIN', 'OWNER'].includes(r)) return 'owner';
  if (['OPERATOR', 'TRADER'].includes(r)) return 'operator';
  return 'viewer';
}