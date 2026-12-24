import { Injectable } from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import type { RiskLevel } from './approval-risk';

export type ApprovalDecision = 'approve' | 'reject';

export interface MobileApprovalRecord {
  id: string;
  userId: string;
  source: string;
  summary: string;
  riskLevel: RiskLevel;
  tier: string;
  actionProfile?: string;
  args?: Record<string, string>;
  target?: string;
  jobPayload?: unknown;
  status: 'pending' | 'approved' | 'rejected' | 'expired';
  createdAt: string;
  expiresAt: string;
}

const TTL_MS = 10 * 60 * 1000;

@Injectable()
export class MobileApprovalStore {
  private readonly entries = new Map<string, MobileApprovalRecord>();

  create(input: Omit<MobileApprovalRecord, 'id' | 'status' | 'createdAt' | 'expiresAt'>): MobileApprovalRecord {
    this.sweep();
    const id = `ap_${randomBytes(10).toString('hex')}`;
    const createdAt = new Date();
    const record: MobileApprovalRecord = {
      ...input,
      id,
      status: 'pending',
      createdAt: createdAt.toISOString(),
      expiresAt: new Date(createdAt.getTime() + TTL_MS).toISOString(),
    };
    this.entries.set(id, record);
    return record;
  }

  get(id: string): MobileApprovalRecord | undefined {
    this.sweep();
    return this.entries.get(id);
  }

  decide(id: string, userId: string, decision: ApprovalDecision): MobileApprovalRecord | undefined {
    this.sweep();
    const record = this.entries.get(id);
    if (!record || record.userId !== userId || record.status !== 'pending') {
      return undefined;
    }
    record.status = decision === 'approve' ? 'approved' : 'rejected';
    return record;
  }

  pendingCount(): number {
    this.sweep();
    return [...this.entries.values()].filter((r) => r.status === 'pending').length;
  }

  private sweep(): void {
    const now = Date.now();
    for (const [id, record] of this.entries) {
      if (record.status === 'pending' && Date.parse(record.expiresAt) <= now) {
        record.status = 'expired';
      }
      if (record.status !== 'pending') {
        this.entries.delete(id);
      }
    }
  }
}