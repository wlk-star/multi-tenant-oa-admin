import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth } from '@nestjs/swagger';
import { UserService } from './user.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { CurrentUser } from '../../common/decorators/user.decorator';
import type { JwtPayloadUser } from '../../common/interfaces/jwt-user.interface';
import {
  CreateUserDto,
  UpdateUserDto,
  QueryUserDto,
  UserResponseDto,
  UserListResponseDto,
  ChangePasswordDto,
  ResetPasswordDto,
  AssignRolesDto,
} from './dto';

type CurrentUserProfileResponse = Omit<UserResponseDto, 'roles'> & {
  roleDetails: NonNullable<UserResponseDto['roles']>;
  roles: string[];
};

@ApiTags('用户管理')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  // 修复：将 /me/profile 放在 /:userId 之前，避免路由冲突
  @Get('me/profile')
  @ApiOperation({ summary: '获取当前用户信息' })
  async getProfile(
    @CurrentUser() user: JwtPayloadUser,
  ): Promise<CurrentUserProfileResponse> {
    const profile = await this.userService.findOne(user.userId);
    const roleDetails = profile.roles ?? [];

    return {
      ...profile,
      roleDetails,
      roles: roleDetails.map((role) => role.roleCode),
    };
  }

  @Post()
  @ApiOperation({ summary: '创建用户' })
  async create(
    @Body() createUserDto: CreateUserDto,
    @CurrentUser() user: JwtPayloadUser,
  ): Promise<UserResponseDto> {
    return this.userService.create(
      createUserDto,
      user.tenantId,
      user.companyId || '',
      user.userId,
    );
  }

  @Get()
  @ApiOperation({ summary: '获取用户列表' })
  async findAll(
    @Query() queryUserDto: QueryUserDto,
    @CurrentUser() user: JwtPayloadUser,
  ): Promise<UserListResponseDto> {
    return this.userService.findAll(queryUserDto, user.tenantId);
  }

  @Get(':userId')
  @ApiOperation({ summary: '获取用户详情' })
  async findOne(@Param('userId') userId: string): Promise<UserResponseDto> {
    return this.userService.findOne(userId);
  }

  @Put(':userId')
  @ApiOperation({ summary: '更新用户' })
  async update(
    @Param('userId') userId: string,
    @Body() updateUserDto: UpdateUserDto,
    @CurrentUser() user: JwtPayloadUser,
  ): Promise<UserResponseDto> {
    return this.userService.update(userId, updateUserDto, user.userId);
  }

  @Delete(':userId')
  @ApiOperation({ summary: '删除用户' })
  async remove(@Param('userId') userId: string): Promise<void> {
    return this.userService.remove(userId);
  }

  @Post(':userId/change-password')
  @ApiOperation({ summary: '修改密码' })
  async changePassword(
    @Param('userId') userId: string,
    @Body() changePasswordDto: ChangePasswordDto,
  ): Promise<{ message: string }> {
    await this.userService.changePassword(userId, changePasswordDto);
    return { message: '密码修改成功' };
  }

  @Post(':userId/reset-password')
  @ApiOperation({ summary: '重置密码' })
  async resetPassword(
    @Param('userId') userId: string,
    @Body() resetPasswordDto: ResetPasswordDto,
  ): Promise<{ message: string }> {
    await this.userService.resetPassword(userId, resetPasswordDto);
    return { message: '密码重置成功' };
  }

  @Post(':userId/assign-roles')
  @ApiOperation({ summary: '分配角色' })
  async assignRoles(
    @Param('userId') userId: string,
    @Body() assignRolesDto: AssignRolesDto,
  ): Promise<{ message: string }> {
    await this.userService.assignRoles(userId, assignRolesDto);
    return { message: '角色分配成功' };
  }

  @Get(':userId/roles')
  @ApiOperation({ summary: '获取用户角色' })
  async getUserRoles(@Param('userId') userId: string) {
    const roles = await this.userService.getUserRoles(userId);
    return { roles };
  }
}
