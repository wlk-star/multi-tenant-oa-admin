import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class UserResponseDto {
  @ApiProperty({ description: '用户ID' })
  id: string;

  @ApiProperty({ description: '租户ID' })
  tenantId: string;

  @ApiProperty({ description: '公司ID' })
  companyId: string;

  @ApiProperty({ description: '用户唯一标识' })
  userId: string;

  @ApiProperty({ description: '用户名' })
  username: string;

  @ApiPropertyOptional({ description: '真实姓名' })
  realName?: string;

  @ApiPropertyOptional({ description: '手机号' })
  phone?: string;

  @ApiPropertyOptional({ description: '邮箱' })
  email?: string;

  @ApiPropertyOptional({ description: '性别 0-女 1-男 2-其他' })
  gender?: number;

  @ApiPropertyOptional({ description: '头像URL' })
  avatar?: string;

  @ApiPropertyOptional({ description: '部门ID' })
  departmentId?: string;

  @ApiPropertyOptional({ description: '职位' })
  position?: string;

  @ApiProperty({ description: '状态 0-禁用 1-启用' })
  status: number;

  @ApiPropertyOptional({ description: '最后登录时间' })
  lastLoginAt?: Date;

  @ApiPropertyOptional({ description: '最后登录IP' })
  lastLoginIp?: string;

  @ApiProperty({ description: '创建时间' })
  createdAt: Date;

  @ApiProperty({ description: '更新时间' })
  updatedAt: Date;

  @ApiPropertyOptional({ description: '角色列表' })
  roles?: Array<{
    roleId: string;
    roleName: string;
    roleCode: string;
  }>;
}

export class UserListResponseDto {
  @ApiProperty({ description: '用户列表', type: [UserResponseDto] })
  list: UserResponseDto[];

  @ApiProperty({ description: '总数' })
  total: number;

  @ApiProperty({ description: '当前页' })
  page: number;

  @ApiProperty({ description: '每页数量' })
  pageSize: number;
}
