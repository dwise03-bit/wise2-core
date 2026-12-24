import { HttpException, HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

const DEFAULT_GUILD_ID = '1512093487145680926';

export interface MobileDiscordChannel {
  id: string;
  name: string;
  type: number;
  position: number;
}

export interface MobileDiscordMessage {
  id: string;
  channelId: string;
  author: string;
  content: string;
  timestamp: string;
}

@Injectable()
export class MobileDiscordService {
  private readonly logger = new Logger(MobileDiscordService.name);

  constructor(private readonly config: ConfigService) {}

  private botToken(): string | undefined {
    return this.config.get<string>('DISCORD_BOT_TOKEN');
  }

  private guildId(): string {
    return (
      this.config.get<string>('DISCORD_GUILD_ID') ??
      this.config.get<string>('WISE2_DISCORD_GUILD_ID') ??
      DEFAULT_GUILD_ID
    );
  }

  private assertBridgeReady(): void {
    if (!this.botToken()) {
      throw new HttpException(
        {
          code: 'discord_bridge_not_configured',
          message: 'Discord bridge not configured yet',
        },
        HttpStatus.NOT_IMPLEMENTED,
      );
    }
  }

  async listChannels(): Promise<{ guildId: string; channels: MobileDiscordChannel[] }> {
    this.assertBridgeReady();
    const guildId = this.guildId();
    const response = await fetch(
      `https://discord.com/api/v10/guilds/${guildId}/channels`,
      {
        headers: { Authorization: `Bot ${this.botToken()}` },
        signal: AbortSignal.timeout(12_000),
      },
    );
    if (!response.ok) {
      this.logger.warn(`Discord channels failed: HTTP ${response.status}`);
      throw new HttpException(
        { message: 'Discord bridge unavailable', status: response.status },
        HttpStatus.BAD_GATEWAY,
      );
    }
    const raw = (await response.json()) as Array<{
      id: string;
      name: string;
      type: number;
      position?: number;
    }>;
    const channels = raw
      .filter((ch) => ch.type === 0 || ch.type === 5)
      .map((ch) => ({
        id: ch.id,
        name: ch.name,
        type: ch.type,
        position: ch.position ?? 0,
      }))
      .sort((a, b) => a.position - b.position);
    return { guildId, channels };
  }

  async listMessages(channelId: string, limit = 25): Promise<MobileDiscordMessage[]> {
    this.assertBridgeReady();
    const bounded = Math.min(Math.max(limit, 1), 50);
    const response = await fetch(
      `https://discord.com/api/v10/channels/${channelId}/messages?limit=${bounded}`,
      {
        headers: { Authorization: `Bot ${this.botToken()}` },
        signal: AbortSignal.timeout(12_000),
      },
    );
    if (!response.ok) {
      throw new HttpException(
        { message: 'Failed to load Discord messages' },
        HttpStatus.BAD_GATEWAY,
      );
    }
    const raw = (await response.json()) as Array<{
      id: string;
      channel_id: string;
      author?: { username?: string };
      content?: string;
      timestamp?: string;
    }>;
    return raw.map((msg) => ({
      id: msg.id,
      channelId: msg.channel_id,
      author: msg.author?.username ?? 'unknown',
      content: msg.content ?? '',
      timestamp: msg.timestamp ?? new Date().toISOString(),
    }));
  }

  async postMessage(channelId: string, content: string): Promise<MobileDiscordMessage> {
    this.assertBridgeReady();
    const trimmed = content.trim();
    if (!trimmed) {
      throw new HttpException('Message content required', HttpStatus.BAD_REQUEST);
    }
    const response = await fetch(
      `https://discord.com/api/v10/channels/${channelId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bot ${this.botToken()}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ content: trimmed.slice(0, 2000) }),
        signal: AbortSignal.timeout(12_000),
      },
    );
    if (!response.ok) {
      throw new HttpException(
        { message: 'Failed to post Discord message' },
        HttpStatus.BAD_GATEWAY,
      );
    }
    const msg = (await response.json()) as {
      id: string;
      channel_id: string;
      author?: { username?: string };
      content?: string;
      timestamp?: string;
    };
    return {
      id: msg.id,
      channelId: msg.channel_id,
      author: msg.author?.username ?? 'wise2',
      content: msg.content ?? trimmed,
      timestamp: msg.timestamp ?? new Date().toISOString(),
    };
  }
}