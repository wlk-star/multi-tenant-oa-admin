import { UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { AuthService } from './auth.service';

jest.mock('bcrypt', () => ({
  compare: jest.fn(),
}));

describe('AuthService', () => {
  it('logs in with username and password without tenant context', async () => {
    const jwtService = {
      sign: jest.fn().mockReturnValue('signed-token'),
    } as unknown as JwtService;
    const userService = {
      findByUsername: jest.fn().mockResolvedValue({
        userId: 'u1',
        username: 'admin',
        tenantId: 'tenant-a',
        companyId: 'company-a',
        phone: '13800000000',
        email: 'admin@example.com',
        password: 'hashed-password',
        status: 1,
      }),
      updateLoginInfo: jest.fn().mockResolvedValue(undefined),
    };
    (bcrypt.compare as jest.Mock).mockResolvedValue(true);

    const authService = new AuthService(jwtService, userService as never);

    const result = await authService.login(
      {
        username: 'admin',
        password: '123456',
      },
      '127.0.0.1',
    );

    expect(userService.findByUsername).toHaveBeenCalledWith('admin');
    expect(userService.updateLoginInfo).toHaveBeenCalledWith('u1', '127.0.0.1');
    expect(result.accessToken).toBe('signed-token');
  });

  it('rejects invalid passwords without checking tenantId', async () => {
    const jwtService = {
      sign: jest.fn(),
    } as unknown as JwtService;
    const userService = {
      findByUsername: jest.fn().mockResolvedValue({
        userId: 'u1',
        username: 'admin',
        tenantId: 'tenant-a',
        companyId: 'company-a',
        phone: '13800000000',
        password: 'hashed-password',
        status: 1,
      }),
      updateLoginInfo: jest.fn(),
    };
    (bcrypt.compare as jest.Mock).mockResolvedValue(false);

    const authService = new AuthService(jwtService, userService as never);

    await expect(
      authService.login(
        {
          username: 'admin',
          password: 'wrong-password',
        },
        '127.0.0.1',
      ),
    ).rejects.toBeInstanceOf(UnauthorizedException);
  });
});
