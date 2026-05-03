import { UserController } from './user.controller';
import { UserService } from './user.service';

describe('UserController', () => {
  it('maps current user roles to roleCode strings for the profile endpoint', async () => {
    const userService = {
      findOne: jest.fn().mockResolvedValue({
        userId: 'admin_1',
        username: 'admin',
        realName: '系统管理员',
        avatar: '',
        roles: [
          {
            roleId: 'role_admin',
            roleName: '系统管理员',
            roleCode: 'admin',
          },
        ],
      }),
    };

    const controller = new UserController(userService as unknown as UserService);

    const profile = await controller.getProfile({
      userId: 'admin_1',
      tenantId: 'system',
      companyId: 'system',
      username: 'admin',
    } as never);

    expect(userService.findOne).toHaveBeenCalledWith('admin_1');
    expect(profile.roles).toEqual(['admin']);
    expect(profile.roleDetails).toEqual([
      {
        roleId: 'role_admin',
        roleName: '系统管理员',
        roleCode: 'admin',
      },
    ]);
  });

  it('reads current user id from request.user.userId', async () => {
    const userService = {
      findOne: jest.fn().mockResolvedValue({
        userId: 'admin_1',
        username: 'admin',
        roles: [],
      }),
    };

    const controller = new UserController(userService as unknown as UserService);

    await controller.getProfile({
      userId: 'admin_1',
      tenantId: 'system',
      companyId: 'system',
      username: 'admin',
    } as never);

    expect(userService.findOne).toHaveBeenCalledWith('admin_1');
  });
});
