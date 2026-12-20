import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

export interface RelayEnvelope<T = unknown> {
  ok: boolean;
  data?: T;
  error?: { code: string; message: string; detail?: string };
  jobId?: string;
}

@Injectable()
export class MobileControlRelayClient {
  private readonly logger = new Logger(MobileControlRelayClient.name);
  private readonly http: AxiosInstance;

  constructor() {
    const baseURL = process.env.CONTROL_RELAY_URL ?? process.env.WISE2_RELAY_URL ?? '';
    const token = process.env.CONTROL_RELAY_TOKEN ?? process.env.WISE2_RELAY_TOKEN ?? '';
    this.http = axios.create({
      baseURL: baseURL.replace(/\/+$/, ''),
      timeout: 30_000,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      validateStatus: () => true,
    });
  }

  get configured(): boolean {
    return Boolean(process.env.CONTROL_RELAY_URL ?? process.env.WISE2_RELAY_URL);
  }

  async health(): Promise<RelayEnvelope> {
    if (!this.configured) {
      return { ok: false, error: { code: 'RELAY_NOT_CONFIGURED', message: 'CONTROL_RELAY_URL not set' } };
    }
    const res = await this.http.get('/v1/relay/health');
    return res.data as RelayEnvelope;
  }

  async fleet(): Promise<RelayEnvelope> {
    if (!this.configured) {
      return { ok: false, error: { code: 'RELAY_NOT_CONFIGURED', message: 'CONTROL_RELAY_URL not set' } };
    }
    const res = await this.http.get('/v1/relay/fleet');
    return res.data as RelayEnvelope;
  }

  async targets(): Promise<RelayEnvelope> {
    if (!this.configured) {
      return { ok: false, error: { code: 'RELAY_NOT_CONFIGURED', message: 'CONTROL_RELAY_URL not set' } };
    }
    const res = await this.http.get('/v1/relay/targets');
    return res.data as RelayEnvelope;
  }

  async submitJob(body: unknown): Promise<RelayEnvelope> {
    if (!this.configured) {
      return { ok: false, error: { code: 'RELAY_NOT_CONFIGURED', message: 'CONTROL_RELAY_URL not set' } };
    }
    const res = await this.http.post('/v1/relay/jobs', body);
    if (res.status >= 400) {
      this.logger.warn(`Relay job rejected: HTTP ${res.status}`);
    }
    return res.data as RelayEnvelope;
  }
}