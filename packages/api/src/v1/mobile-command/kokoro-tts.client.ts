import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

@Injectable()
export class KokoroTtsClient {
  private readonly logger = new Logger(KokoroTtsClient.name);
  private readonly http: AxiosInstance;
  private readonly baseUrl: string;

  constructor() {
    this.baseUrl = (process.env.WISE2_TTS_URL ?? 'http://127.0.0.1:3015').replace(/\/+$/, '');
    this.http = axios.create({
      baseURL: this.baseUrl,
      timeout: 30_000,
      responseType: 'arraybuffer',
      validateStatus: () => true,
    });
  }

  isConfigured(): boolean {
    return Boolean(process.env.WISE2_TTS_URL ?? true);
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  async synthesize(input: {
    text: string;
    voice?: string;
    speed?: number;
    lang?: string;
  }): Promise<{ ok: true; data: Buffer; contentType: string } | { ok: false; status: number; message: string }> {
    try {
      const response = await this.http.post(
        '/tts',
        {
          text: input.text,
          voice: input.voice ?? 'am_michael',
          speed: input.speed ?? 1.0,
          lang: input.lang ?? 'en-us',
        },
        { headers: { Accept: 'audio/wav' } },
      );
      if (response.status >= 400) {
        return {
          ok: false,
          status: response.status,
          message: `Kokoro TTS returned HTTP ${response.status}`,
        };
      }
      const contentType =
        (response.headers['content-type'] as string | undefined) ?? 'audio/wav';
      return { ok: true, data: Buffer.from(response.data), contentType };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'TTS request failed';
      this.logger.warn(`Kokoro TTS error: ${message}`);
      return { ok: false, status: 502, message };
    }
  }

  async listVoices(): Promise<{ ok: true; data: unknown } | { ok: false; status: number; message: string }> {
    try {
      const response = await this.http.get('/voices', { responseType: 'json' });
      if (response.status >= 400) {
        return { ok: false, status: response.status, message: `Kokoro voices HTTP ${response.status}` };
      }
      return { ok: true, data: response.data };
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Voices request failed';
      return { ok: false, status: 502, message };
    }
  }
}