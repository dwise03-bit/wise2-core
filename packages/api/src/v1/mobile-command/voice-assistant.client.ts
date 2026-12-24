import { Injectable, Logger } from '@nestjs/common';
import axios from 'axios';

@Injectable()
export class VoiceAssistantClient {
  private readonly logger = new Logger(VoiceAssistantClient.name);
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = (process.env.VOICE_ASSISTANT_URL ?? 'http://127.0.0.1:3002').replace(/\/+$/, '');
  }

  async transcribeBase64(audioBase64: string, language = 'en'): Promise<string | null> {
    try {
      const { data, status } = await axios.post(
        `${this.baseUrl}/transcribe`,
        { audio: audioBase64, language },
        { timeout: 60_000 },
      );
      if (status >= 400) return null;
      return typeof data?.transcript === 'string' ? data.transcript : null;
    } catch (error) {
      this.logger.warn(
        `Voice assistant transcribe failed: ${error instanceof Error ? error.message : error}`,
      );
      return null;
    }
  }
}