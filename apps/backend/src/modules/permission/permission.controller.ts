import { Controller, Get, Post, Body, UseGuards } from '@nestjs/common';
import { PermissionService } from './permission.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';
import { RequirePermissions } from './decorators/permission.decorator';
import { PermissionGuard } from './guards/permission.guard';

@Controller('permission')
@UseGuards(JwtAuthGuard, PermissionGuard)
export class PermissionController {
  constructor(private readonly permissionService: PermissionService) {}

  /**
   * 获取当前用户的权限列表
   */
  @Get('my-permissions')
  async getMyPermissions(@CurrentUser() user: any) {
    const permissions = await this.permissionService.getUserPermissions(
      user.userId,
    );
    return permissions.map((permission) => permission.permissionCode);
  }

  /**
   * 创建角色
   */
  @Post('role')
  @RequirePermissions('system:role:create')
  async createRole(
    @Body()
    data: {
      roleName: string;
      roleCode: string;
      description?: string;
    },
    @CurrentUser() user: any,
  ) {
    return this.permissionService.createRole({
      ...data,
      tenantId: user.tenantId,
    });
  }

  /**
   * 为角色分配权限
   */
  @Post('role/assign-permissions')
  @RequirePermissions('system:role:assign')
  async assignPermissionsToRole(
    @Body() data: { roleId: string; permissionIds: string[] },
  ) {
    await this.permissionService.assignPermissionsToRole(
      data.roleId,
      data.permissionIds,
    );
    return { message: '权限分配成功' };
  }

  /**
   * 为用户分配角色
   */
  @Post('user/assign-roles')
  @RequirePermissions('system:user:assign-role')
  async assignRolesToUser(
    @Body() data: { userId: string; roleIds: string[] },
  ) {
    await this.permissionService.assignRolesToUser(data.userId, data.roleIds);
    return { message: '角色分配成功' };
  }
}
