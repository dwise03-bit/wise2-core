import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { RiskLevel } from './approval-risk';

export interface ConfirmTokenRecord {
  token: string;
  userId: string;
  intent: string;
  source: string;
  riskLevel: RiskLevel;
  payload: Record<string, unknown>;
  createdAt: number;
  expiresAt: number;
  consumed: boolean;
}

const DEFAULT_TTL_MS = 5 * 60 * 1000;

@Injectable()
export class ConfirmTokenStore {
  private readonly entries = new Map<string, ConfirmTokenRecord>();

  create(input: {
    userId: string;
    intent: string;
    source: string;
    riskLevel: RiskLevel;
    payload?: Record<string, unknown>;
    ttlMs?: number;
  }): ConfirmTokenRecord {
    this.sweep();
    const token = `ct_${randomBytes(16).toString('hex')}`;
    const createdAt = Date.now();
    const record: ConfirmTokenRecord = {
      token,
      userId: input.userId,
      intent: input.intent,
      source: input.source,
      riskLevel: input.riskLevel,
      payload: input.payload ?? {},
      createdAt,
      expiresAt: createdAt + (input.ttlMs ?? DEFAULT_TTL_MS),
      consumed: false,
    };
    this.entries.set(token, record);
    return record;
  }

  consume(token: string, userId: string): ConfirmTokenRecord | undefined {
    this.sweep();
    const record = this.entries.get(token);
    if (!record || record.consumed || record.userId !== userId) {
      return undefined;
    }
    if (record.expiresAt <= Date.now()) {
      this.entries.delete(token);
      return undefined;
    }
    record.consumed = true;
    return record;
  }

  peek(token: string): ConfirmTokenRecord | undefined {
    this.sweep();
    const record = this.entries.get(token);
    if (!record || record.expiresAt <= Date.now()) {
      return undefined;
    }
    return record;
  }

  pendingCountForUser(userId: string): number {
    this.sweep();
    let count = 0;
    for (const record of this.entries.values()) {
      if (record.userId === userId && !record.consumed) count += 1;
    }
    return count;
  }

  listPending(): ConfirmTokenRecord[] {
    this.sweep();
    return [...this.entries.values()].filter((r) => !r.consumed);
  }

  private sweep(): void {
    const now = Date.now();
    for (const [key, record] of this.entries) {
      if (record.expiresAt <= now || record.consumed) {
        this.entries.delete(key);
      }
    }
  }
}