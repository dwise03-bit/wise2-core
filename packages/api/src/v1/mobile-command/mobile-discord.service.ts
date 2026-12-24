import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

const DEFAULT_GUILD_ID = '1512093487145680926';

export interface DiscordNotConfiguredBody {
  ok: false;
  code: 'DISCORD_NOT_CONFIGURED';
  message: string;
  guildId: string;
  appId: string | null;
}

@Injectable()
export class MobileDiscordService {
  private readonly logger = new Logger(MobileDiscordService.name);
  private readonly http: AxiosInstance;

  constructor() {
    const bridge = process.env.WISE2_DISCORD_BRIDGE_URL ?? '';
    this.http = axios.create({
      baseURL: bridge.replace(/\/+$/, ''),
      timeout: 15_000,
      validateStatus: () => true,
    });
  }

  guildId(): string {
    return process.env.WISE2_DISCORD_GUILD_ID ?? DEFAULT_GUILD_ID;
  }

  appId(): string | null {
    return process.env.WISE2_DISCORD_APP_ID ?? '1512638268225622147';
  }

  bridgeConfigured(): boolean {
    return Boolean((process.env.WISE2_DISCORD_BRIDGE_URL ?? '').trim());
  }

  configuredChannelIds(): string[] {
    const raw = process.env.WISE2_DISCORD_CHANNEL_IDS ?? '';
    return raw
      .split(',')
      .map((id) => id.trim())
      .filter(Boolean);
  }

  assertConfigured(): void {
    if (!this.bridgeConfigured()) {
      throw new HttpException(
        this.notConfiguredBody('Discord bridge is not configured. Set WISE2_DISCORD_BRIDGE_URL when wise2-discord-gateway is live.'),
        HttpStatus.NOT_IMPLEMENTED,
      );
    }
  }

  notConfiguredBody(detail?: string): DiscordNotConfiguredBody {
    return {
      ok: false,
      code: 'DISCORD_NOT_CONFIGURED',
      message:
        detail ??
        'Discord integration is not configured. Provide WISE2_DISCORD_BRIDGE_URL and WISE2_DISCORD_CHANNEL_IDS via environment.',
      guildId: this.guildId(),
      appId: this.appId(),
    };
  }

  async listChannels(): Promise<{ channels: Array<{ id: string; name: string; type: number }> }> {
    this.assertConfigured();
    const { data, status } = await this.http.get('/v1/discord/channels', {
      params: { guildId: this.guildId() },
    });
    if (status === 501 || status === 503) {
      throw new HttpException(this.notConfiguredBody(), HttpStatus.NOT_IMPLEMENTED);
    }
    if (status >= 400) {
      this.logger.warn(`Discord bridge channels failed: HTTP ${status}`);
      throw new HttpException('Discord bridge rejected channel list request', HttpStatus.BAD_GATEWAY);
    }
    const channels = Array.isArray(data?.channels) ? data.channels : data?.data?.channels ?? [];
    const allow = this.configuredChannelIds();
    const filtered =
      allow.length > 0
        ? channels.filter((ch: { id: string }) => allow.includes(ch.id))
        : channels;
    return { channels: filtered };
  }

  async fetchMessages(channelId: string, limit = 25): Promise<{ messages: unknown[] }> {
    this.assertConfigured();
    this.assertChannelAllowed(channelId);
    const { data, status } = await this.http.get('/v1/discord/messages', {
      params: { guildId: this.guildId(), channelId, limit },
    });
    if (status === 501) {
      throw new HttpException(this.notConfiguredBody(), HttpStatus.NOT_IMPLEMENTED);
    }
    if (status >= 400) {
      throw new HttpException('Discord bridge rejected message fetch', HttpStatus.BAD_GATEWAY);
    }
    return { messages: data?.messages ?? data?.data?.messages ?? [] };
  }

  async postMessage(channelId: string, content: string): Promise<{ messageId: string | null }> {
    this.assertConfigured();
    this.assertChannelAllowed(channelId);
    const { data, status } = await this.http.post('/v1/discord/messages', {
      guildId: this.guildId(),
      channelId,
      content,
    });
    if (status === 501) {
      throw new HttpException(this.notConfiguredBody(), HttpStatus.NOT_IMPLEMENTED);
    }
    if (status >= 400) {
      throw new HttpException('Discord bridge rejected message post', HttpStatus.BAD_GATEWAY);
    }
    return { messageId: data?.messageId ?? data?.id ?? null };
  }

  /** Voice / mobile `discord.post` intent until bridge is live. */
  assertPostIntentStub(): never {
    throw new HttpException(
      {
        ...this.notConfiguredBody(
          'discord.post is gated but the Discord bridge is not live yet. Configure WISE2_DISCORD_BRIDGE_URL when wise2-discord-gateway is deployed.',
        ),
        intent: 'discord.post',
      },
      HttpStatus.NOT_IMPLEMENTED,
    );
  }

  discordStatusSummary(): string {
    const bridge = this.bridgeConfigured();
    const channels = this.configuredChannelIds();
    return bridge
      ? `Discord guild ${this.guildId()} bridge configured; ${channels.length} channel id(s) in WISE2_DISCORD_CHANNEL_IDS.`
      : `Discord guild ${this.guildId()} bridge inactive. Set WISE2_DISCORD_BRIDGE_URL to enable live channel access.`;
  }

  private assertChannelAllowed(channelId: string): void {
    const allow = this.configuredChannelIds();
    if (allow.length > 0 && !allow.includes(channelId)) {
      throw new HttpException('Channel is not in WISE2_DISCORD_CHANNEL_IDS allowlist', HttpStatus.FORBIDDEN);
    }
  }
}