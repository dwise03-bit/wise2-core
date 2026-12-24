import { Injectable, NotFoundException } from '@nestjs/common';
import { APIManager } from '../config/api-manager';
import { HermesGenerationResolver } from '../hermes/hermes-generation.config';
import { assessCommandRisk, canAutoExecute } from './mobile-risk';
import { MobileApprovalStore } from './mobile-approval.store';

export interface MobileNodeStatus {
  id: string;
  name: string;
  status: 'online' | 'degraded' | 'offline' | 'unknown';
  role: string;
  detail?: string;
}

export interface MobileServiceStatus {
  id: string;
  name: string;
  status: 'healthy' | 'degraded' | 'offline';
}

@Injectable()
export class MobileCommandService {
  constructor(
    private readonly approvals: MobileApprovalStore,
    private readonly apiManager: APIManager,
  ) {}

  async getStatus(tenantUserId: string) {
    const pendingCount = this.approvals.countPending(tenantUserId);
    const pending = this.approvals.listPending(tenantUserId);
    const gpu = await this.probeOllama();
    const apis = await this.apiManager.healthCheck();

    const nodes: MobileNodeStatus[] = [
      {
        id: 'wise2-api',
        name: 'WISE² API',
        status: 'online',
        role: 'gateway',
      },
      {
        id: 'ollama',
        name: 'Local GPU / Ollama',
        status: gpu.status,
        role: 'inference',
        detail: gpu.model,
      },
    ];

    const services: MobileServiceStatus[] = [
      {
        id: 'hermes',
        name: 'Hermes',
        status: gpu.status === 'online' ? 'healthy' : 'degraded',
      },
      {
        id: 'discord-bridge',
        name: 'Discord bridge',
        status: process.env.DISCORD_BOT_TOKEN ? 'healthy' : 'offline',
      },
    ];

    return {
      generatedAt: new Date().toISOString(),
      pendingApprovals: pendingCount,
      approvals: pending,
      nodes,
      gpus: nodes.filter((n) => n.role === 'inference'),
      services,
      integrations: {
        discordConfigured: Boolean(process.env.DISCORD_BOT_TOKEN),
        apisHealthy:
          Array.isArray(apis?.services) &&
          apis.services.every((s) => s.status === 'healthy')
            ? 'healthy'
            : 'degraded',
      },
    };
  }

  async runCommand(
    tenantUserId: string,
    command: string,
    source: string,
    confirmToken?: string,
  ) {
    const risk = assessCommandRisk(command);
    const resolvedApprovalId = this.approvals.resolveConfirmToken(confirmToken);

    if (risk.requiresConfirmToken && !resolvedApprovalId) {
      const pending = this.approvals.createPending({
        tenantUserId,
        command,
        intent: risk.intent,
        level: risk.level,
        source,
      });
      const token = this.approvals.issueConfirmToken(pending.id);
      return {
        status: 'pending_confirmation',
        requires_confirm: true,
        approval_level: risk.level,
        approval_id: pending.id,
        confirm_token: token,
        intent: risk.intent,
        message: `${risk.label}: confirm on device before WISE² runs this command.`,
      };
    }

    if (resolvedApprovalId) {
      const decided = this.approvals.decide(
        tenantUserId,
        resolvedApprovalId,
        'approve',
      );
      if (!decided || decided.status !== 'approved') {
        return {
          status: 'rejected',
          message: 'Confirmation expired or invalid.',
        };
      }
    } else if (!canAutoExecute(risk.level)) {
      const pending = this.approvals.createPending({
        tenantUserId,
        command,
        intent: risk.intent,
        level: risk.level,
        source,
      });
      return {
        status: 'pending_approval',
        requires_confirm: true,
        approval_level: risk.level,
        approval_id: pending.id,
        intent: risk.intent,
        message: `${risk.label}: approval required.`,
      };
    }

    return {
      status: 'completed',
      requires_confirm: false,
      approval_level: risk.level,
      intent: risk.intent,
      message: `WISE² queued "${command.trim()}" from ${source}.`,
      result: {
        executor: 'wise2-mobile-gateway',
        acknowledgedAt: new Date().toISOString(),
      },
    };
  }

  decideApproval(
    tenantUserId: string,
    id: string,
    decision: 'approve' | 'reject',
    note?: string,
  ) {
    const item = this.approvals.decide(tenantUserId, id, decision);
    if (!item) {
      throw new NotFoundException('Approval not found');
    }
    return {
      id: item.id,
      status: item.status,
      level: item.level,
      intent: item.intent,
      note: note ?? null,
      confirm_token:
        item.status === 'approved' && item.level >= 2
          ? this.approvals.issueConfirmToken(item.id)
          : undefined,
    };
  }

  async runVoiceCommand(
    tenantUserId: string,
    transcript: string,
    source: string,
    confirmToken?: string,
  ) {
    const commandResult = await this.runCommand(
      tenantUserId,
      transcript,
      source,
      confirmToken,
    );
    const replyText =
      typeof commandResult.message === 'string'
        ? commandResult.message
        : 'WISE² received your voice command.';
    return {
      ...commandResult,
      transcript: transcript.trim(),
      reply_text: replyText,
      speak: true,
      voice: 'am_michael',
    };
  }

  private async probeOllama(): Promise<{
    status: 'online' | 'degraded' | 'offline';
    model?: string;
  }> {
    const configuredEndpoint =
      process.env.HERMES_ENDPOINT ||
      process.env.OLLAMA_BASE_URL ||
      'http://127.0.0.1:11434';
    try {
      const tagsUrl = configuredEndpoint.includes('/v1/chat/completions')
        ? configuredEndpoint.replace('/v1/chat/completions', '/v1/models')
        : `${configuredEndpoint.replace(/\/+$/, '')}/api/tags`;
      const response = await fetch(tagsUrl, {
        method: 'GET',
        signal: AbortSignal.timeout(5000),
      });
      if (!response.ok) {
        return { status: 'degraded' };
      }
      const config = HermesGenerationResolver.resolve('fast');
      return { status: 'online', model: config.model };
    } catch {
      return { status: 'offline' };
    }
  }
}