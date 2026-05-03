import { Injectable, Logger, OnApplicationBootstrap } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { Repository } from 'typeorm';
import { Menu } from '../../modules/menu/entities/menu.entity';
import { Permission } from '../../modules/permission/entities/permission.entity';
import { Role } from '../../modules/permission/entities/role.entity';
import { RolePermission } from '../../modules/permission/entities/role-permission.entity';
import { UserRole } from '../../modules/permission/entities/user-role.entity';
import { User } from '../../modules/user/entities/user.entity';

const SYSTEM_TENANT_ID = 'system';
const SYSTEM_COMPANY_ID = 'system';
const DEFAULT_ADMIN_PASSWORD = '123456';

type DefaultMenuDefinition = {
  menuId: string;
  parentId?: string;
  menuName: string;
  menuCode: string;
  menuType: string;
  menuPath: string;
  componentPath: string;
  icon: string;
  sortOrder: number;
  isExternal: number;
  isCache: number;
  isVisible: number;
  permissionCode: string;
  remark: string;
};

const DEFAULT_PERMISSIONS = [
  ['perm_system_user_list', '用户列表', 'system:user:list', '/users', 'GET'],
  ['perm_system_user_view', '用户详情', 'system:user:view', '/users/:userId', 'GET'],
  ['perm_system_user_create', '创建用户', 'system:user:create', '/users', 'POST'],
  ['perm_system_user_update', '更新用户', 'system:user:update', '/users/:userId', 'PUT'],
  ['perm_system_user_delete', '删除用户', 'system:user:delete', '/users/:userId', 'DELETE'],
  ['perm_system_user_assign_role', '分配用户角色', 'system:user:assign-role', '/permission/user/assign-roles', 'POST'],
  ['perm_system_menu_list', '菜单列表', 'system:menu:list', '/menu', 'GET'],
  ['perm_system_menu_view', '菜单详情', 'system:menu:view', '/menu/:menuId', 'GET'],
  ['perm_system_menu_tree', '菜单树', 'system:menu:tree', '/menu/tree/all', 'GET'],
  ['perm_system_menu_create', '创建菜单', 'system:menu:create', '/menu', 'POST'],
  ['perm_system_menu_update', '更新菜单', 'system:menu:update', '/menu/:menuId', 'PUT'],
  ['perm_system_menu_delete', '删除菜单', 'system:menu:delete', '/menu/:menuId', 'DELETE'],
  ['perm_system_role_create', '创建角色', 'system:role:create', '/permission/role', 'POST'],
  ['perm_system_role_assign', '分配角色权限', 'system:role:assign', '/permission/role/assign-permissions', 'POST'],
] as const;

const DEFAULT_MENUS: readonly DefaultMenuDefinition[] = [
  {
    menuId: 'menu_system_root',
    menuName: '系统管理',
    menuCode: 'system',
    menuType: 'DIRECTORY',
    menuPath: '/system',
    componentPath: '',
    icon: 'lucide:settings-2',
    sortOrder: 100,
    isExternal: 0,
    isCache: 0,
    isVisible: 1,
    permissionCode: '',
    remark: '系统管理目录',
  },
  {
    menuId: 'menu_system_user',
    parentId: 'menu_system_root',
    menuName: '用户管理',
    menuCode: 'system:user',
    menuType: 'MENU',
    menuPath: '/system/user',
    componentPath: 'system/user/index',
    icon: 'lucide:users',
    sortOrder: 1,
    isExternal: 0,
    isCache: 0,
    isVisible: 1,
    permissionCode: 'system:user:list',
    remark: '用户管理页面',
  },
  {
    menuId: 'menu_system_menu',
    parentId: 'menu_system_root',
    menuName: '菜单管理',
    menuCode: 'system:menu',
    menuType: 'MENU',
    menuPath: '/system/menu',
    componentPath: 'system/menu/index',
    icon: 'lucide:menu',
    sortOrder: 2,
    isExternal: 0,
    isCache: 0,
    isVisible: 1,
    permissionCode: 'system:menu:list',
    remark: '菜单管理页面',
  },
] as const;

@Injectable()
export class DevelopmentSeedService implements OnApplicationBootstrap {
  private readonly logger = new Logger(DevelopmentSeedService.name);

  constructor(
    private readonly configService: ConfigService,
    @InjectRepository(User)
    private readonly userRepo: Repository<User>,
    @InjectRepository(Role)
    private readonly roleRepo: Repository<Role>,
    @InjectRepository(Permission)
    private readonly permissionRepo: Repository<Permission>,
    @InjectRepository(UserRole)
    private readonly userRoleRepo: Repository<UserRole>,
    @InjectRepository(RolePermission)
    private readonly rolePermissionRepo: Repository<RolePermission>,
    @InjectRepository(Menu)
    private readonly menuRepo: Repository<Menu>,
  ) {}

  async onApplicationBootstrap() {
    await this.seedDefaultAdminData();
  }

  async seedDefaultAdminData() {
    if (this.configService.get<string>('NODE_ENV') !== 'development') {
      return;
    }

    const adminUser = await this.ensureAdminUser();
    const adminRole = await this.ensureAdminRole();
    const permissions = await this.ensurePermissions();

    await this.ensureUserRole(adminUser.userId, adminRole.roleId);
    for (const permission of permissions) {
      await this.ensureRolePermission(adminRole.roleId, permission.permissionId);
    }
    for (const menu of DEFAULT_MENUS) {
      await this.ensureMenu(menu);
    }

    this.logger.log('Development admin access data is ready');
  }

  private async ensureAdminUser(): Promise<User> {
    const existing = await this.userRepo.findOne({
      where: { username: 'admin' },
    });
    const password = await bcrypt.hash(DEFAULT_ADMIN_PASSWORD, 10);

    return this.userRepo.save({
      ...(existing ?? {}),
      tenantId: existing?.tenantId || SYSTEM_TENANT_ID,
      companyId: existing?.companyId || SYSTEM_COMPANY_ID,
      userId: existing?.userId || 'admin_1',
      username: 'admin',
      password,
      realName: '系统管理员',
      phone: '13800000000',
      email: 'admin@example.com',
      status: 1,
      createdBy: existing?.createdBy || 'admin_1',
      updatedBy: 'admin_1',
    });
  }

  private async ensureAdminRole(): Promise<Role> {
    const existing = await this.roleRepo.findOne({
      where: { roleCode: 'admin', tenantId: SYSTEM_TENANT_ID },
    });

    return this.roleRepo.save({
      ...(existing ?? {}),
      tenantId: SYSTEM_TENANT_ID,
      roleId: existing?.roleId || 'role_admin',
      roleName: '管理员',
      roleCode: 'admin',
      description: '系统管理员角色',
      status: 1,
    });
  }

  private async ensurePermissions(): Promise<Permission[]> {
    const permissions: Permission[] = [];

    for (const [permissionId, permissionName, permissionCode, resourcePath, requestMethod] of DEFAULT_PERMISSIONS) {
      const existing = await this.permissionRepo.findOne({
        where: { permissionCode, tenantId: SYSTEM_TENANT_ID },
      });

      permissions.push(
        await this.permissionRepo.save({
          ...(existing ?? {}),
          tenantId: SYSTEM_TENANT_ID,
          permissionId: existing?.permissionId || permissionId,
          permissionName,
          permissionCode,
          description: `${permissionName}权限`,
          resourceType: 'API',
          resourcePath,
          requestMethod,
          status: 1,
        }),
      );
    }

    return permissions;
  }

  private async ensureUserRole(userId: string, roleId: string) {
    const existing = await this.userRoleRepo.findOne({
      where: { userId, roleId },
    });
    if (existing) {
      return existing;
    }

    return this.userRoleRepo.save({ userId, roleId });
  }

  private async ensureRolePermission(roleId: string, permissionId: string) {
    const existing = await this.rolePermissionRepo.findOne({
      where: { roleId, permissionId },
    });
    if (existing) {
      return existing;
    }

    return this.rolePermissionRepo.save({ roleId, permissionId });
  }

  private async ensureMenu(menu: (typeof DEFAULT_MENUS)[number]) {
    const existing = await this.menuRepo.findOne({
      where: { menuCode: menu.menuCode, tenantId: SYSTEM_TENANT_ID },
    });

    return this.menuRepo.save({
      ...(existing ?? {}),
      tenantId: SYSTEM_TENANT_ID,
      menuId: existing?.menuId || menu.menuId,
      parentId: menu.parentId,
      menuName: menu.menuName,
      menuCode: menu.menuCode,
      menuType: menu.menuType,
      menuPath: menu.menuPath,
      componentPath: menu.componentPath,
      icon: menu.icon,
      sortOrder: menu.sortOrder,
      isExternal: menu.isExternal,
      isCache: menu.isCache,
      isVisible: menu.isVisible,
      permissionCode: menu.permissionCode,
      remark: menu.remark,
      status: 1,
    });
  }
}
