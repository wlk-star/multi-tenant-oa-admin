import { PermissionController } from './permission.controller';
import { PermissionService } from './permission.service';

describe('PermissionController', () => {
  it('returns permission codes for the current user', async () => {
    const permissionService = {
      getUserPermissions: jest.fn().mockResolvedValue([
        {
          permissionId: 'permission_user_list',
          permissionCode: 'system:user:list',
        },
        {
          permissionId: 'permission_menu_list',
          permissionCode: 'system:menu:list',
        },
      ]),
    };

    const controller = new PermissionController(
      permissionService as unknown as PermissionService,
    );

    const permissions = await controller.getMyPermissions({
      userId: 'admin_1',
    });

    expect(permissionService.getUserPermissions).toHaveBeenCalledWith('admin_1');
    expect(permissions).toEqual([
      'system:user:list',
      'system:menu:list',
    ]);
  });
});
