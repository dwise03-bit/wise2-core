import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { TenantRole } from '@prisma/client';
import { HvacSuiteRequest, requireRole } from '../hvac-suite.types';

export const HVAC_ROLES_KEY = 'hvac_suite_roles';

export const HvacRoles = (...roles: TenantRole[]) => SetMetadata(HVAC_ROLES_KEY, roles);

@Injectable()
export class HvacSuiteRoleGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const allowed = this.reflector.getAllAndOverride<TenantRole[] | undefined>(
      HVAC_ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );
    if (!allowed?.length) return true;

    const req = context.switchToHttp().getRequest<HvacSuiteRequest>();
    const role = requireRole(req);
    if (!allowed.includes(role)) {
      throw new ForbiddenException('Insufficient permissions');
    }
    return true;
  }
}