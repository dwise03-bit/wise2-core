import { Injectable } from '@nestjs/common';
import { MobileControlBridgeClient } from './mobile-control-bridge.client';
import { MobileControlRelayClient } from './mobile-control-relay.client';
import { MobileApprovalStore } from './mobile-approval.store';
import { ConfirmTokenStore } from './confirm-token.store';
import { MobileDiscordService } from './mobile-discord.service';

@Injectable()
export class MobileStatusService {
  constructor(
    private readonly bridge: MobileControlBridgeClient,
    private readonly relay: MobileControlRelayClient,
    private readonly approvals: MobileApprovalStore,
    private readonly confirmTokens: ConfirmTokenStore,
    private readonly discord: MobileDiscordService,
  ) {}

  async getStatus(userId: string): Promise<Record<string, unknown>> {
    const [bridgeHealth, bridgeStatus, docker, gpu, ollama, relayHealth, fleet] =
      await Promise.all([
        this.bridge.health(),
        this.bridge.aggregateStatus(),
        this.bridge.dockerServices(),
        this.bridge.gpuMetrics(),
        this.bridge.ollamaStatus(),
        this.relay.health(),
        this.relay.fleet(),
      ]);

    const relayTargets =
      relayHealth.ok && fleet.ok
        ? (fleet.data as { targets?: unknown[] } | undefined)?.targets ?? []
        : [];

    return {
      generatedAt: new Date().toISOString(),
      nodes: {
        relay: relayHealth.ok
          ? { status: 'ok', targetCount: relayTargets.length }
          : { status: 'degraded', error: relayHealth.error?.message ?? 'unreachable' },
        bridge: bridgeHealth,
      },
      gpus: gpu ?? { status: 'unknown' },
      docker: { services: docker },
      ollama: ollama ?? { status: 'unknown' },
      controlBridgeDetail: bridgeStatus,
      relayFleet: fleet.ok ? fleet.data : { status: 'unreachable' },
      discord: {
        guildId: this.discord.guildId(),
        bridgeConfigured: this.discord.bridgeConfigured(),
        configuredChannelCount: this.discord.configuredChannelIds().length,
      },
      pendingApprovals:
        this.approvals.pendingCount() + this.confirmTokens.pendingCountForUser(userId),
    };
  }
}