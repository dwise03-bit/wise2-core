import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { HvacSuiteRequest, requireRole, requireTenantId, requireUserId } from '../hvac-suite.types';

export const HvacTenantId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => requireTenantId(ctx.switchToHttp().getRequest()),
);

export const HvacUserId = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => requireUserId(ctx.switchToHttp().getRequest()),
);

export const HvacRole = createParamDecorator((_: unknown, ctx: ExecutionContext) =>
  requireRole(ctx.switchToHttp().getRequest()),
);

export const HvacRequest = createParamDecorator(
  (_: unknown, ctx: ExecutionContext) => ctx.switchToHttp().getRequest<HvacSuiteRequest>(),
);