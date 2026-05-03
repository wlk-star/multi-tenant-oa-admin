import { BadRequestException, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';
import { LoginDto } from './dto/auth.dto';

describe('AuthController', () => {
  it('accepts login payload without tenantId under the global validation pipe', async () => {
    const validationPipe = new ValidationPipe({
      whitelist: true,
      transform: true,
      forbidNonWhitelisted: true,
    });

    await expect(
      validationPipe.transform(
        {
          username: 'admin',
          password: '123456',
        },
        {
          type: 'body',
          metatype: LoginDto,
        },
      ),
    ).resolves.toMatchObject({
      username: 'admin',
      password: '123456',
    });
  });

  it('allows login without tenant header', async () => {
    const authService = {
      login: jest.fn().mockResolvedValue({
        accessToken: 'token',
        expiresIn: 604800,
        user: {
          id: 'u1',
          username: 'admin',
          phone: '13800000000',
        },
      }),
    };

    const app: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: authService,
        },
      ],
    }).compile();

    const controller = app.get<AuthController>(AuthController);
    const dto = {
      username: 'admin',
      password: '123456',
    } as LoginDto;

    await controller.login(dto, '127.0.0.1');

    expect(authService.login).toHaveBeenCalledWith(dto, '127.0.0.1');
  });

  it('throws BadRequestException when refresh token header is missing', async () => {
    const app: TestingModule = await Test.createTestingModule({
      controllers: [AuthController],
      providers: [
        {
          provide: AuthService,
          useValue: {
            refreshToken: jest.fn(),
          },
        },
      ],
    }).compile();

    const controller = app.get<AuthController>(AuthController);

    await expect(controller.refresh('')).rejects.toBeInstanceOf(
      BadRequestException,
    );
  });
});
