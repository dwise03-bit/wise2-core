import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

@Injectable()
export class MobileControlBridgeClient {
  private readonly logger = new Logger(MobileControlBridgeClient.name);
  private readonly http: AxiosInstance;

  constructor() {
    const baseURL = process.env.CONTROL_BRIDGE_URL ?? '';
    const token = process.env.CONTROL_BRIDGE_TOKEN ?? '';
    this.http = axios.create({
      baseURL,
      timeout: 12_000,
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      validateStatus: () => true,
    });
  }

  get configured(): boolean {
    return Boolean(process.env.CONTROL_BRIDGE_URL);
  }

  async health(): Promise<{ status: string; latencyMs?: number; message?: string }> {
    if (!this.configured) {
      return { status: 'unconfigured', message: 'CONTROL_BRIDGE_URL not set' };
    }
    const start = Date.now();
    const res = await this.http.get('/v1/control/health');
    if (res.status >= 400) {
      return { status: 'unreachable', message: `HTTP ${res.status}` };
    }
    return { status: 'ok', latencyMs: Date.now() - start };
  }

  async aggregateStatus(): Promise<Record<string, unknown> | { status: 'unreachable'; error: string }> {
    if (!this.configured) {
      return { status: 'unreachable', error: 'CONTROL_BRIDGE_URL not set' };
    }
    const res = await this.http.get('/v1/control/status');
    if (res.status >= 400) {
      return { status: 'unreachable', error: `HTTP ${res.status}` };
    }
    return res.data?.data ?? res.data;
  }

  async dockerServices(): Promise<Array<{ name: string; status: string }>> {
    if (!this.configured) return [];
    const res = await this.http.get('/v1/control/docker/services');
    if (res.status >= 400) return [];
    const services = res.data?.data?.services ?? [];
    return services.map((s: Record<string, string>) => ({
      name: s.name ?? s.Service ?? 'unknown',
      status: s.status ?? s.State ?? 'unknown',
    }));
  }

  async gpuMetrics(): Promise<Record<string, unknown> | null> {
    if (!this.configured) return null;
    const res = await this.http.get('/v1/control/host/gpu');
    if (res.status >= 400) return null;
    return res.data?.data ?? res.data;
  }

  async ollamaStatus(): Promise<Record<string, unknown> | null> {
    if (!this.configured) return null;
    const res = await this.http.get('/v1/control/ollama/status');
    if (res.status >= 400) return null;
    return res.data?.data ?? res.data;
  }
}