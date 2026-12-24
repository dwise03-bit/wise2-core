import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { TenantService } from '../../revenue-os/tenant/tenant.service';
import { HvacSuiteRequest } from '../hvac-suite.types';

/**
 * HVAC Suite tenant context — same resolution as Revenue OS TenantGuard but
 * without REVENUE_OS_ENABLED / revenueOsEnabled gating.
 */
@Injectable()
export class HvacSuiteTenantGuard implements CanActivate {
  constructor(private readonly tenantService: TenantService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<HvacSuiteRequest>();
    const userId = request.user?.id;
    if (!userId) {
      throw new UnauthorizedException('Authentication required');
    }

    const header = request.headers?.['x-tenant-id'];
    const requestedTenantId =
      typeof header === 'string' && header.length > 0 ? header : undefined;

    const tenant = await this.tenantService.resolveForUser(userId, requestedTenantId);
    if (!tenant) {
      throw new ForbiddenException('No accessible tenant for this account');
    }

    request.tenant = tenant;
    request.tenant_id = tenant.tenantId;
    request.user_id = userId;
    request.hvac_role = tenant.role;
    return true;
  }
}