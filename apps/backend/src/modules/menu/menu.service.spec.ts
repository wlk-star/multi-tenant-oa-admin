import { BadRequestException } from '@nestjs/common';

import { MenuService } from './menu.service';

describe('MenuService', () => {
  it('builds a menu tree when root menus use null parentId', async () => {
    const menuRepo = {
      find: jest.fn().mockResolvedValue([
        {
          tenantId: 'system',
          menuId: 'menu_system_root',
          parentId: null,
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
          permissionCode: null,
        },
        {
          tenantId: 'system',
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
        },
      ]),
    };

    const permissionService = {
      getUserPermissions: jest.fn().mockResolvedValue([
        { permissionCode: 'system:user:list' },
      ]),
    };

    const service = new MenuService(
      menuRepo as never,
      permissionService as never,
    );

    const tree = await service.getUserMenuTree('admin_1', 'system');

    expect(tree).toHaveLength(1);
    expect(tree[0]).toMatchObject({
      menuId: 'menu_system_root',
    });
    expect(tree[0].children).toHaveLength(1);
  });

  it('filters menu tree by user permissions while keeping parent directories', async () => {
    const menuRepo = {
      find: jest.fn().mockResolvedValue([
        {
          tenantId: 'system',
          menuId: 'menu_system_root',
          parentId: null,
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
          permissionCode: null,
        },
        {
          tenantId: 'system',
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
        },
        {
          tenantId: 'system',
          menuId: 'menu_system_role',
          parentId: 'menu_system_root',
          menuName: '角色管理',
          menuCode: 'system:role',
          menuType: 'MENU',
          menuPath: '/system/role',
          componentPath: 'system/role/index',
          icon: 'lucide:shield',
          sortOrder: 2,
          isExternal: 0,
          isCache: 0,
          isVisible: 1,
          permissionCode: 'system:role:list',
        },
      ]),
    };
    const permissionService = {
      getUserPermissions: jest.fn().mockResolvedValue([
        { permissionCode: 'system:user:list' },
      ]),
    };

    const service = new MenuService(
      menuRepo as never,
      permissionService as never,
    );

    const tree = await service.getUserMenuTree('admin_1', 'system');

    expect(tree).toHaveLength(1);
    expect(tree[0]?.children).toEqual([
      expect.objectContaining({
        menuId: 'menu_system_user',
      }),
    ]);
  });

  it('throws BadRequestException when deleting a menu that still has children', async () => {
    const menuRepo = {
      find: jest.fn().mockResolvedValue([{ menuId: 'child_menu' }]),
    };
    const permissionService = {
      getUserPermissions: jest.fn(),
    };

    const service = new MenuService(
      menuRepo as never,
      permissionService as never,
    );

    await expect(service.delete('menu_system_root')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
