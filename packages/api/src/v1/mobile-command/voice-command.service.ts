import { BadRequestException, Injectable } from '@nestjs/common';
import { assessVoiceIntentRisk } from './approval-risk';
import { ConfirmTokenStore } from './confirm-token.store';
import { KokoroTtsClient } from './kokoro-tts.client';
import { MobileDiscordService } from './mobile-discord.service';
import { TtsPlaybackStore } from './tts-playback.store';
import { VoiceCommandMapService } from './voice-command-map.service';

export type VoiceSource = 'watch-ultra-3' | 'ios' | 'razr' | 'iphone';

export interface VoiceCommandRequest {
  transcript: string;
  source: VoiceSource;
  speak: boolean;
  voice: string;
  speed: number;
  confirm_token: string | null;
}

export interface VoiceCommandResponse {
  ok: boolean;
  matched_intent: string | null;
  approval: 'none' | 'gated';
  requires_confirm: boolean;
  confirm_token: string | null;
  reply_text: string;
  tts_url: string | null;
  risk_level?: number;
  risk_tier?: string;
}

@Injectable()
export class VoiceCommandService {
  constructor(
    private readonly mapService: VoiceCommandMapService,
    private readonly confirmStore: ConfirmTokenStore,
    private readonly discord: MobileDiscordService,
    private readonly kokoro: KokoroTtsClient,
    private readonly playback: TtsPlaybackStore,
  ) {}

  async execute(userId: string, body: VoiceCommandRequest, apiBasePath = '/api/v1/voice'): Promise<VoiceCommandResponse> {
    const transcript = (body.transcript ?? '').trim();
    if (!transcript) {
      throw new BadRequestException('transcript is required');
    }

    const entry = this.mapService.matchTranscript(transcript);
    if (!entry) {
      const reply = 'I did not match that to a WISE² voice command. Try a phrase from the command map.';
      return this.finalize(body, {
        ok: false,
        matched_intent: null,
        approval: 'none',
        requires_confirm: false,
        confirm_token: null,
        reply_text: reply,
        tts_url: null,
      }, apiBasePath);
    }

    const map = this.mapService.getMap();
    const risk = assessVoiceIntentRisk({
      intent: entry.intent,
      approval: entry.approval,
      actionDescription: entry.action,
      transcript,
      requireConfirmFor: map.security.require_confirm_for,
    });

    if (entry.intent === 'discord.status') {
      const reply = this.discord.discordStatusSummary();
      return this.finalize(body, {
        ok: true,
        matched_intent: entry.intent,
        approval: 'none',
        requires_confirm: false,
        confirm_token: null,
        reply_text: reply,
        tts_url: null,
        risk_level: 0,
        risk_tier: risk.tier,
      }, apiBasePath);
    }

    if (entry.intent === 'discord.post') {
      if (!body.confirm_token) {
        const token = this.confirmStore.create({
          userId,
          intent: entry.intent,
          source: body.source,
          riskLevel: Math.max(risk.level, 2) as 0 | 1 | 2 | 3,
          payload: { transcript },
        });
        const reply =
          'discord.post requires approval and a live Discord bridge. Confirm to continue; the action will return not configured until WISE2_DISCORD_BRIDGE_URL is set.';
        return this.finalize(body, {
          ok: false,
          matched_intent: entry.intent,
          approval: 'gated',
          requires_confirm: true,
          confirm_token: token.token,
          reply_text: reply,
          tts_url: null,
          risk_level: risk.level,
          risk_tier: risk.tier,
        }, apiBasePath);
      }
      const consumed = this.confirmStore.consume(body.confirm_token, userId);
      if (!consumed) {
        return this.finalize(body, {
          ok: false,
          matched_intent: entry.intent,
          approval: 'gated',
          requires_confirm: true,
          confirm_token: null,
          reply_text: 'Confirm token is invalid or expired. Repeat the command to request a new token.',
          tts_url: null,
        }, apiBasePath);
      }
      this.discord.assertPostIntentStub();
    }

    if (risk.requiresConfirm && !body.confirm_token) {
      const confirmationPhrase = map.confirmation_phrase?.toLowerCase();
      const hasPhrase = confirmationPhrase && transcript.toLowerCase().includes(confirmationPhrase);

      if (risk.requiresConfirmToken && !hasPhrase) {
        const token = this.confirmStore.create({
          userId,
          intent: entry.intent,
          source: body.source,
          riskLevel: risk.level,
          payload: { transcript },
        });
        const reply = `${risk.summary}. Say "${map.confirmation_phrase}" or resubmit with confirm_token to proceed.`;
        return this.finalize(body, {
          ok: false,
          matched_intent: entry.intent,
          approval: 'gated',
          requires_confirm: true,
          confirm_token: token.token,
          reply_text: reply,
          tts_url: null,
          risk_level: risk.level,
          risk_tier: risk.tier,
        }, apiBasePath);
      }

      if (!hasPhrase) {
        const token = this.confirmStore.create({
          userId,
          intent: entry.intent,
          source: body.source,
          riskLevel: risk.level,
          payload: { transcript },
        });
        const reply = `${risk.summary} Approve with confirm_token to run ${entry.intent}.`;
        return this.finalize(body, {
          ok: false,
          matched_intent: entry.intent,
          approval: 'gated',
          requires_confirm: true,
          confirm_token: token.token,
          reply_text: reply,
          tts_url: null,
          risk_level: risk.level,
          risk_tier: risk.tier,
        }, apiBasePath);
      }
    }

    if (body.confirm_token) {
      const consumed = this.confirmStore.consume(body.confirm_token, userId);
      if (!consumed) {
        return this.finalize(body, {
          ok: false,
          matched_intent: entry.intent,
          approval: entry.approval,
          requires_confirm: true,
          confirm_token: null,
          reply_text: 'Confirm token is invalid or expired.',
          tts_url: null,
        }, apiBasePath);
      }
    }

    const reply = `Acknowledged ${entry.intent}. ${entry.action}`;
    return this.finalize(body, {
      ok: true,
      matched_intent: entry.intent,
      approval: entry.approval,
      requires_confirm: false,
      confirm_token: null,
      reply_text: reply,
      tts_url: null,
      risk_level: risk.level,
      risk_tier: risk.tier,
    }, apiBasePath);
  }

  private async finalize(
    body: VoiceCommandRequest,
    response: VoiceCommandResponse,
    apiBasePath: string,
  ): Promise<VoiceCommandResponse> {
    if (!body.speak || !response.reply_text) {
      return response;
    }
    const synth = await this.kokoro.synthesize({
      text: response.reply_text.slice(0, 2000),
      voice: body.voice,
      speed: body.speed,
    });
    if (!synth.ok) {
      return { ...response, tts_url: null };
    }
    const id = this.playback.store(synth.data, synth.contentType);
    return { ...response, tts_url: `${apiBasePath}/playback/${id}` };
  }
}