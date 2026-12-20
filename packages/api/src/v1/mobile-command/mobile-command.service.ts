import {
  BadRequestException,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { mapOpsProfileToRisk } from './approval-risk';
import { MobileApprovalStore } from './mobile-approval.store';
import { parseMobileCommand } from './mobile-command.parser';
import { MobileRelaySigningService } from './mobile-relay-signing.service';
import { VoiceCommandService, type VoiceSource } from './voice-command.service';

export type MobileCommandSource = 'razr' | 'iphone' | 'watch-ultra-3';

export interface MobileCommandResult {
  status: 'completed' | 'queued' | 'pending_approval' | 'rejected' | 'failed';
  summary: string;
  spokenReply: string;
  requiresApproval: boolean;
  approvalId: string | null;
  jobId: string | null;
  riskLevel?: number;
  riskTier?: string;
}

@Injectable()
export class MobileCommandService {
  constructor(
    private readonly relaySigning: MobileRelaySigningService,
    private readonly approvals: MobileApprovalStore,
    private readonly voiceCommands: VoiceCommandService,
  ) {}

  async submitCommand(input: {
    user: { id: string; email?: string; role?: string };
    command: string;
    source: MobileCommandSource;
    confirm?: boolean;
  }): Promise<MobileCommandResult> {
    const parsed = parseMobileCommand(input.command);
    if (!parsed) {
      throw new BadRequestException('Unknown or unsupported command. Use allowlisted ops profiles such as status, services, restart, deploy.');
    }

    const risk = mapOpsProfileToRisk(parsed.actionProfile);
    const spokenBase = `${parsed.actionProfile} on ${parsed.target}`;

    if (risk.requiresConfirm && !input.confirm) {
      const approval = this.approvals.create({
        userId: input.user.id,
        source: input.source,
        summary: spokenBase,
        riskLevel: risk.level,
        tier: risk.tier,
        actionProfile: parsed.actionProfile,
        args: parsed.args,
        target: parsed.target,
      });
      return {
        status: 'pending_approval',
        summary: risk.summary,
        spokenReply: `${risk.summary}. Approval id ${approval.id}.`,
        requiresApproval: true,
        approvalId: approval.id,
        jobId: null,
        riskLevel: risk.level,
        riskTier: risk.tier,
      };
    }

    if (risk.level >= 2 && !['FOUNDER', 'ADMIN', 'OWNER', 'OPERATOR'].includes((input.user.role ?? '').toUpperCase())) {
      throw new ForbiddenException('Insufficient role for this command profile');
    }

    const submit = await this.relaySigning.submitSignedJob({
      userId: input.user.id,
      displayName: input.user.email ?? input.user.id,
      role: input.user.role ?? 'viewer',
      target: parsed.target,
      environment: process.env.MOBILE_CONTROL_ENVIRONMENT ?? 'production',
      actionProfile: parsed.actionProfile,
      args: parsed.args,
      confirmations:
        input.confirm && risk.requiresConfirm
          ? [{ sequence: 1, confirmedAt: new Date().toISOString(), environmentEcho: process.env.MOBILE_CONTROL_ENVIRONMENT ?? 'production' }]
          : [],
    });

    if (!submit.ok) {
      return {
        status: 'failed',
        summary: submit.message ?? submit.code ?? 'Relay rejected command',
        spokenReply: submit.message ?? 'Command failed.',
        requiresApproval: false,
        approvalId: null,
        jobId: submit.jobId ?? null,
        riskLevel: risk.level,
        riskTier: risk.tier,
      };
    }

    return {
      status: risk.level >= 1 ? 'queued' : 'completed',
      summary: `${parsed.actionProfile} accepted for ${parsed.target}`,
      spokenReply: `${parsed.actionProfile} routed to control relay.`,
      requiresApproval: false,
      approvalId: null,
      jobId: submit.jobId ?? null,
      riskLevel: risk.level,
      riskTier: risk.tier,
    };
  }

  async decideApproval(input: {
    userId: string;
    approvalId: string;
    decision: 'approve' | 'reject';
    user: { id: string; email?: string; role?: string };
  }): Promise<MobileCommandResult> {
    const record = this.approvals.decide(input.approvalId, input.userId, input.decision);
    if (!record) {
      throw new BadRequestException('Approval not found, expired, or not owned by this user');
    }
    if (input.decision === 'reject') {
      return {
        status: 'rejected',
        summary: 'Approval rejected',
        spokenReply: 'Action denied.',
        requiresApproval: false,
        approvalId: record.id,
        jobId: null,
      };
    }

    if (!record.actionProfile || !record.target) {
      throw new BadRequestException('Approval record missing action metadata');
    }

    return this.submitCommand({
      user: input.user,
      command: rebuildCommand(record.actionProfile, record.target, record.args),
      source: record.source as MobileCommandSource,
      confirm: true,
    });
  }

  /** Delegates business-os style free text through the voice map when possible. */
  async submitBusinessOsText(user: { id: string; email?: string; role?: string }, text: string) {
    const voice = await this.voiceCommands.execute(user.id, {
      transcript: text,
      source: 'ios',
      speak: false,
      voice: 'am_michael',
      speed: 1,
      confirm_token: null,
    }, '/api/v1/voice');

    if (voice.matched_intent) {
      return {
        operationId: `business-os-voice-${Date.now()}`,
        status: voice.ok ? 'completed' : 'pending',
        message: voice.reply_text,
        auditEventId: null,
        result: { summary: voice.reply_text, module: 'voice', intent: voice.matched_intent },
      };
    }

    const parsed = parseMobileCommand(text);
    if (parsed) {
      const mobile = await this.submitCommand({
        user,
        command: text,
        source: 'iphone',
        confirm: false,
      });
      return {
        operationId: `business-os-mobile-${Date.now()}`,
        status: mobile.status === 'pending_approval' ? 'pending' : mobile.status,
        message: mobile.summary,
        auditEventId: null,
        result: { summary: mobile.summary, module: 'mobile-command' },
      };
    }

    throw new BadRequestException('Unknown or unsupported command');
  }
}

function rebuildCommand(
  profile: string,
  target: string,
  args?: Record<string, string>,
): string {
  const tokens = [profile, target, ...(args ? Object.values(args) : [])];
  return tokens.filter(Boolean).join(' ');
}