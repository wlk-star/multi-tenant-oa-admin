import { createParamDecorator, ExecutionContext } from '@nestjs/common';

/**
 * 租户ID装饰器
 * 从请求中提取租户ID
 */
export const TenantId = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): string => {
    const request = ctx.switchToHttp().getRequest();
    return request.tenantId || request.headers['x-tenant-id'];
  },
);

/**
 * 当前用户装饰器
 * 从请求中提取当前登录用户信息
 */
export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext) => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);
