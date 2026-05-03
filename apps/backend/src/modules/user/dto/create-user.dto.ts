import {
  IsString,
  IsNotEmpty,
  IsOptional,
  IsEmail,
  IsInt,
  MinLength,
  MaxLength,
  Matches,
  IsIn,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateUserDto {
  @ApiProperty({ description: '用户名', example: 'zhangsan' })
  @IsString()
  @IsNotEmpty({ message: '用户名不能为空' })
  @MinLength(3, { message: '用户名至少3个字符' })
  @MaxLength(50, { message: '用户名最多50个字符' })
  @Matches(/^[a-zA-Z0-9_]+$/, { message: '用户名只能包含字母、数字和下划线' })
  username: string;

  @ApiProperty({ description: '密码', example: '123456' })
  @IsString()
  @IsNotEmpty({ message: '密码不能为空' })
  @MinLength(6, { message: '密码至少6个字符' })
  @MaxLength(20, { message: '密码最多20个字符' })
  password: string;

  @ApiPropertyOptional({ description: '真实姓名', example: '张三' })
  @IsString()
  @IsOptional()
  @MaxLength(50, { message: '真实姓名最多50个字符' })
  realName?: string;

  @ApiPropertyOptional({ description: '手机号', example: '13800138000' })
  @IsString()
  @IsOptional()
  @Matches(/^1[3-9]\d{9}$/, { message: '手机号格式不正确' })
  phone?: string;

  @ApiPropertyOptional({ description: '邮箱', example: 'zhangsan@example.com' })
  @IsEmail({}, { message: '邮箱格式不正确' })
  @IsOptional()
  email?: string;

  @ApiPropertyOptional({ description: '性别 0-女 1-男 2-其他', example: 1 })
  @IsInt()
  @IsOptional()
  @IsIn([0, 1, 2], { message: '性别值必须是0、1或2' })
  gender?: number;

  @ApiPropertyOptional({ description: '头像URL' })
  @IsString()
  @IsOptional()
  avatar?: string;

  @ApiPropertyOptional({ description: '部门ID' })
  @IsString()
  @IsOptional()
  departmentId?: string;

  @ApiPropertyOptional({ description: '职位', example: '开发工程师' })
  @IsString()
  @IsOptional()
  @MaxLength(100, { message: '职位最多100个字符' })
  position?: string;

  @ApiPropertyOptional({ description: '状态 0-禁用 1-启用', example: 1 })
  @IsInt()
  @IsOptional()
  @IsIn([0, 1], { message: '状态值必须是0或1' })
  status?: number;

  @ApiPropertyOptional({ description: '角色ID列表', example: ['role_001'] })
  @IsOptional()
  roleIds?: string[];
}
