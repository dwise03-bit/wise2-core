import { TenantRole } from '@prisma/client';
import { TenantContext } from '../revenue-os/tenant/tenant-context';

export interface HvacSuiteRequest {
  user?: { id: string; email: string; role?: string };
  tenant?: TenantContext;
  tenant_id?: string;
  user_id?: string;
  hvac_role?: TenantRole;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
}

export type HvacOfficeRole = 'OWNER' | 'ADMIN' | 'DISPATCHER';
export type HvacWriteRole = HvacOfficeRole | 'TECHNICIAN';

export function requireTenantId(req: HvacSuiteRequest): string {
  const tenantId = req.tenant_id ?? req.tenant?.tenantId;
  if (!tenantId) throw new Error('Missing tenant context');
  return tenantId;
}

export function requireUserId(req: HvacSuiteRequest): string {
  const userId = req.user_id ?? req.user?.id;
  if (!userId) throw new Error('Missing user context');
  return userId;
}

export function requireRole(req: HvacSuiteRequest): TenantRole {
  const role = req.hvac_role ?? req.tenant?.role;
  if (!role) throw new Error('Missing role context');
  return role;
}