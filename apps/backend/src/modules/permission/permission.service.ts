import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Role } from './entities/role.entity';
import { Permission } from './entities/permission.entity';
import { RolePermission } from './entities/role-permission.entity';
import { UserRole } from './entities/user-role.entity';
import { snowflakeId } from '../../common/utils/snowflake.util';

@Injectable()
export class PermissionService {
  constructor(
    @InjectRepository(Role)
    private roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private permissionRepo: Repository<Permission>,
    @InjectRepository(RolePermission)
    private rolePermissionRepo: Repository<RolePermission>,
    @InjectRepository(UserRole)
    private userRoleRepo: Repository<UserRole>,
  ) {}

  /**
   * 检查用户是否拥有指定权限
   */
  async hasPermissions(
    userId: string,
    permissionCodes: string[],
  ): Promise<boolean> {
    // 获取用户的所有角色
    const userRoles = await this.userRoleRepo.find({
      where: { userId },
    });

    if (userRoles.length === 0) {
      return false;
    }

    const roleIds = userRoles.map((ur) => ur.roleId);

    // 获取角色的所有权限
    const rolePermissions = await this.rolePermissionRepo
      .createQueryBuilder('rp')
      .where('rp.roleId IN (:...roleIds)', { roleIds })
      .getMany();

    const permissionIds = rolePermissions.map((rp) => rp.permissionId);

    // 获取权限详情
    const permissions = await this.permissionRepo
      .createQueryBuilder('p')
      .where('p.permissionId IN (:...permissionIds)', { permissionIds })
      .andWhere('p.status = :status', { status: 1 })
      .getMany();

    const userPermissionCodes = permissions.map((p) => p.permissionCode);

    // 检查是否拥有所有所需权限
    return permissionCodes.every((code) =>
      userPermissionCodes.includes(code),
    );
  }

  /**
   * 获取用户的所有权限
   */
  async getUserPermissions(userId: string): Promise<Permission[]> {
    const userRoles = await this.userRoleRepo.find({
      where: { userId },
    });

    if (userRoles.length === 0) {
      return [];
    }

    const roleIds = userRoles.map((ur) => ur.roleId);

    const rolePermissions = await this.rolePermissionRepo
      .createQueryBuilder('rp')
      .where('rp.roleId IN (:...roleIds)', { roleIds })
      .getMany();

    const permissionIds = rolePermissions.map((rp) => rp.permissionId);

    return this.permissionRepo
      .createQueryBuilder('p')
      .where('p.permissionId IN (:...permissionIds)', { permissionIds })
      .andWhere('p.status = :status', { status: 1 })
      .getMany();
  }

  /**
   * 为角色分配权限
   */
  async assignPermissionsToRole(
    roleId: string,
    permissionIds: string[],
  ): Promise<void> {
    // 删除旧的权限关联
    await this.rolePermissionRepo.delete({ roleId });

    // 创建新的权限关联
    const rolePermissions = permissionIds.map((permissionId) => ({
      roleId,
      permissionId,
    }));

    await this.rolePermissionRepo.save(rolePermissions);
  }

  /**
   * 为用户分配角色
   */
  async assignRolesToUser(userId: string, roleIds: string[]): Promise<void> {
    // 删除旧的角色关联
    await this.userRoleRepo.delete({ userId });

    // 创建新的角色关联
    const userRoles = roleIds.map((roleId) => ({
      userId,
      roleId,
    }));

    await this.userRoleRepo.save(userRoles);
  }

  /**
   * 创建角色
   */
  async createRole(data: {
    roleName: string;
    roleCode: string;
    description?: string;
    tenantId: string;
  }): Promise<Role> {
    const role = this.roleRepo.create({
      roleId: snowflakeId.nextId(),
      roleName: data.roleName,
      roleCode: data.roleCode,
      description: data.description,
      tenantId: data.tenantId,
      status: 1,
    });

    return this.roleRepo.save(role);
  }

  /**
   * 创建权限
   */
  async createPermission(data: {
    permissionName: string;
    permissionCode: string;
    description?: string;
    resourceType: string;
    resourcePath?: string;
    requestMethod?: string;
    tenantId: string;
  }): Promise<Permission> {
    const permission = this.permissionRepo.create({
      permissionId: snowflakeId.nextId(),
      permissionName: data.permissionName,
      permissionCode: data.permissionCode,
      description: data.description,
      resourceType: data.resourceType,
      resourcePath: data.resourcePath,
      requestMethod: data.requestMethod,
      tenantId: data.tenantId,
      status: 1,
    });

    return this.permissionRepo.save(permission);
  }
}
