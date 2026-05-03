import { ConfigService } from '@nestjs/config';
import { DevelopmentSeedService } from './development-seed.service';

jest.mock('bcrypt', () => ({
  hash: jest.fn().mockResolvedValue('hashed-password'),
}));

describe('DevelopmentSeedService', () => {
  const createConfigService = (env: string) =>
    ({
      get: jest.fn((key: string, defaultValue?: string) => {
        if (key === 'NODE_ENV') {
          return env;
        }
        return defaultValue;
      }),
    }) as unknown as ConfigService;

  it('seeds default admin access data in development', async () => {
    const userRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const roleRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const permissionRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const userRoleRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const rolePermissionRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation(async (value) => value),
    };
    const menuRepo = {
      findOne: jest.fn().mockResolvedValue(null),
      save: jest.fn().mockImplementation(async (value) => value),
    };

    const service = new DevelopmentSeedService(
      createConfigService('development'),
      userRepo as never,
      roleRepo as never,
      permissionRepo as never,
      userRoleRepo as never,
      rolePermissionRepo as never,
      menuRepo as never,
    );

    await service.seedDefaultAdminData();

    expect(userRepo.save).toHaveBeenCalled();
    expect(roleRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        roleCode: 'admin',
      }),
    );
    expect(permissionRepo.save).toHaveBeenCalled();
    expect(userRoleRepo.save).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'admin_1',
      }),
    );
    expect(rolePermissionRepo.save).toHaveBeenCalled();
    expect(menuRepo.save).toHaveBeenCalled();
  });

  it('does nothing outside development', async () => {
    const userRepo = {
      findOne: jest.fn(),
      save: jest.fn(),
    };
    const service = new DevelopmentSeedService(
      createConfigService('production'),
      userRepo as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
      {} as never,
    );

    await service.seedDefaultAdminData();

    expect(userRepo.findOne).not.toHaveBeenCalled();
    expect(userRepo.save).not.toHaveBeenCalled();
  });
});
