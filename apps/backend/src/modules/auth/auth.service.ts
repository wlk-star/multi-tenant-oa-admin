import { Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { LoginDto, LoginResponseDto } from './dto/auth.dto';
import { JwtPayload } from './strategies/jwt.strategy';
import { UserService } from '../user/user.service';

@Injectable()
export class AuthService {
  constructor(
    private jwtService: JwtService,
    private userService: UserService,
  ) {}

  /**
   * 用户登录
   */
  async login(
    loginDto: LoginDto,
    ip?: string,
  ): Promise<LoginResponseDto> {
    const user = await this.validateUser(loginDto.username, loginDto.password);

    if (!user) {
      throw new UnauthorizedException('用户名或密码错误');
    }

    // 检查用户状态
    if (user.status === 0) {
      throw new UnauthorizedException('用户已被禁用');
    }

    // 更新登录信息
    if (ip) {
      await this.userService.updateLoginInfo(user.userId, ip);
    }

    const payload: JwtPayload = {
      sub: user.userId,
      username: user.username,
      tenantId: user.tenantId,
      companyId: user.companyId,
    };

    const accessToken = this.jwtService.sign(payload);

    return {
      accessToken,
      expiresIn: 7 * 24 * 60 * 60, // 7天
      user: {
        id: user.userId,
        username: user.username,
        phone: user.phone,
        email: user.email,
      },
    };
  }

  /**
   * 验证用户
   */
  private async validateUser(
    username: string,
    password: string,
  ): Promise<any> {
    const user = await this.userService.findByUsername(username);

    if (!user) {
      return null;
    }

    // 验证密码
    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return null;
    }

    return user;
  }

  /**
   * 验证Token
   */
  async verifyToken(token: string): Promise<JwtPayload> {
    try {
      return this.jwtService.verify<JwtPayload>(token);
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  /**
   * 刷新Token
   */
  async refreshToken(oldToken: string): Promise<{ accessToken: string }> {
    const payload = await this.verifyToken(oldToken);

    const newPayload: JwtPayload = {
      sub: payload.sub,
      username: payload.username,
      tenantId: payload.tenantId,
      companyId: payload.companyId,
    };

    return {
      accessToken: this.jwtService.sign(newPayload),
    };
  }

  /**
   * 密码加密
   */
  async hashPassword(password: string): Promise<string> {
    return bcrypt.hash(password, 10);
  }

  /**
   * 密码验证
   */
  async comparePassword(password: string, hash: string): Promise<boolean> {
    return bcrypt.compare(password, hash);
  }
}
