import { Injectable } from '@nestjs/common';
import { randomBytes } from 'crypto';
import type { ApprovalLevel } from './mobile-risk';

export type MobileApprovalStatus = 'pending' | 'approved' | 'rejected' | 'expired';

export interface MobileApproval {
  id: string;
  title: string;
  summary: string;
  command: string;
  intent: string;
  level: ApprovalLevel;
  status: MobileApprovalStatus;
  createdAt: string;
  expiresAt: string;
  tenantUserId: string;
  source: string;
}

@Injectable()
export class MobileApprovalStore {
  private readonly approvals = new Map<string, MobileApproval>();
  private readonly confirmTokens = new Map<string, { approvalId: string; expiresAt: number }>();

  listPending(tenantUserId: string): MobileApproval[] {
    this.purgeExpired();
    return [...this.approvals.values()].filter(
      (item) => item.tenantUserId === tenantUserId && item.status === 'pending',
    );
  }

  countPending(tenantUserId: string): number {
    return this.listPending(tenantUserId).length;
  }

  createPending(input: {
    tenantUserId: string;
    command: string;
    intent: string;
    level: ApprovalLevel;
    source: string;
    title?: string;
    summary?: string;
  }): MobileApproval {
    const id = randomBytes(8).toString('hex');
    const now = Date.now();
    const approval: MobileApproval = {
      id,
      title: input.title ?? `Approve: ${input.intent}`,
      summary: input.summary ?? input.command,
      command: input.command,
      intent: input.intent,
      level: input.level,
      status: 'pending',
      createdAt: new Date(now).toISOString(),
      expiresAt: new Date(now + 5 * 60 * 1000).toISOString(),
      tenantUserId: input.tenantUserId,
      source: input.source,
    };
    this.approvals.set(id, approval);
    return approval;
  }

  issueConfirmToken(approvalId: string): string {
    const token = randomBytes(12).toString('hex');
    this.confirmTokens.set(token, {
      approvalId,
      expiresAt: Date.now() + 5 * 60 * 1000,
    });
    return token;
  }

  resolveConfirmToken(token: string | undefined): string | null {
    if (!token) {
      return null;
    }
    const entry = this.confirmTokens.get(token);
    if (!entry || entry.expiresAt < Date.now()) {
      this.confirmTokens.delete(token ?? '');
      return null;
    }
    this.confirmTokens.delete(token);
    return entry.approvalId;
  }

  decide(
    tenantUserId: string,
    id: string,
    decision: 'approve' | 'reject',
  ): MobileApproval | null {
    const approval = this.approvals.get(id);
    if (!approval || approval.tenantUserId !== tenantUserId) {
      return null;
    }
    if (approval.status !== 'pending') {
      return approval;
    }
    if (new Date(approval.expiresAt).getTime() < Date.now()) {
      approval.status = 'expired';
      return approval;
    }
    approval.status = decision === 'approve' ? 'approved' : 'rejected';
    return approval;
  }

  get(id: string): MobileApproval | undefined {
    return this.approvals.get(id);
  }

  private purgeExpired(): void {
    const now = Date.now();
    for (const [id, approval] of this.approvals) {
      if (
        approval.status === 'pending' &&
        new Date(approval.expiresAt).getTime() < now
      ) {
        approval.status = 'expired';
        this.approvals.set(id, approval);
      }
    }
    for (const [token, entry] of this.confirmTokens) {
      if (entry.expiresAt < now) {
        this.confirmTokens.delete(token);
      }
    }
  }
}