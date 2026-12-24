import { Injectable, OnModuleInit } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface VoiceCommandEntry {
  phrase: string;
  intent: string;
  action: string;
  approval: 'none' | 'gated';
}

export interface VoiceCommandMap {
  version: string;
  wake_phrase: string;
  arm_phrase: string;
  confirmation_phrase: string;
  safe_mode: boolean;
  commands: VoiceCommandEntry[];
  security: {
    never_interpret_as: string;
    require_confirm_for: string[];
    voice_requirements: string[];
    routing: string;
  };
}

@Injectable()
export class VoiceCommandMapService implements OnModuleInit {
  private map!: VoiceCommandMap;

  onModuleInit(): void {
    this.reload();
  }

  reload(): void {
    const candidates = [
      join(process.cwd(), 'config/hermes/wise2-voice-command-map.v1.json'),
      join(process.cwd(), '../../config/hermes/wise2-voice-command-map.v1.json'),
      join(__dirname, '../../../../../config/hermes/wise2-voice-command-map.v1.json'),
    ];
    let raw: string | undefined;
    for (const path of candidates) {
      try {
        raw = readFileSync(path, 'utf8');
        break;
      } catch {
        // try next path
      }
    }
    if (!raw) {
      throw new Error('wise2-voice-command-map.v1.json not found');
    }
    this.map = JSON.parse(raw) as VoiceCommandMap;
  }

  getMap(): VoiceCommandMap {
    return this.map;
  }

  matchTranscript(transcript: string): VoiceCommandEntry | null {
    const normalized = normalize(transcript);
    if (!normalized) return null;

    for (const entry of this.map.commands) {
      const phrase = normalize(entry.phrase);
      if (normalized === phrase || normalized.includes(phrase)) {
        return entry;
      }
    }

    for (const entry of this.map.commands) {
      const intentWords = entry.intent.replace(/\./g, ' ');
      if (normalized.includes(intentWords)) {
        return entry;
      }
    }

    return null;
  }

  getByIntent(intent: string): VoiceCommandEntry | undefined {
    return this.map.commands.find((c) => c.intent === intent);
  }
}

function normalize(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[^\w\s']/g, ' ')
    .replace(/\s+/g, ' ');
}