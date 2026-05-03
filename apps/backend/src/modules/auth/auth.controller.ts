import {
  BadRequestException,
  Controller,
  Post,
  Body,
  Ip,
  Headers,
} from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, LoginResponseDto } from './dto/auth.dto';
import { Public } from '../../common/decorators/public.decorator';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  /**
   * 用户登录
   */
  @Public()
  @Post('login')
  async login(
    @Body() loginDto: LoginDto,
    @Ip() ip: string,
  ): Promise<LoginResponseDto> {
    return this.authService.login(loginDto, ip);
  }

  /**
   * 刷新Token
   */
  @Public()
  @Post('refresh')
  async refresh(@Headers('authorization') authorization: string) {
    const token = authorization?.replace('Bearer ', '');
    if (!token) {
      throw new BadRequestException('Token不能为空');
    }
    return this.authService.refreshToken(token);
  }

  /**
   * 登出
   */
  @Post('logout')
  async logout() {
    // TODO: 实现登出逻辑(如清除Redis中的token)
    return { message: '登出成功' };
  }
}
