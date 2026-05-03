import {
  Injectable,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Like, DataSource, In } from 'typeorm';
import * as bcrypt from 'bcrypt';
import { User } from './entities/user.entity';
import { UserRole } from '../permission/entities/user-role.entity';
import { Role } from '../permission/entities/role.entity';
import { snowflakeId } from '../../common/utils/snowflake.util';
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

@Injectable()
export class UserService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    @InjectRepository(UserRole)
    private userRoleRepository: Repository<UserRole>,
    @InjectRepository(Role)
    private roleRepository: Repository<Role>,
    private dataSource: DataSource,
  ) {}

  async create(
    createUserDto: CreateUserDto,
    tenantId: string,
    companyId: string,
    operatorId: string,
  ): Promise<UserResponseDto> {
    // 检查用户名唯一性
    const existingUser = await this.userRepository.findOne({
      where: { username: createUserDto.username },
    });
    if (existingUser) {
      throw new ConflictException('用户名已存在');
    }

    // 检查手机号唯一性
    if (createUserDto.phone) {
      const existingPhone = await this.userRepository.findOne({
        where: { phone: createUserDto.phone },
      });
      if (existingPhone) {
        throw new ConflictException('手机号已存在');
      }
    }

    // 检查邮箱唯一性
    if (createUserDto.email) {
      const existingEmail = await this.userRepository.findOne({
        where: { email: createUserDto.email },
      });
      if (existingEmail) {
        throw new ConflictException('邮箱已存在');
      }
    }

    const hashedPassword = await bcrypt.hash(createUserDto.password, 10);
    const userId = `user_${snowflakeId.nextId()}`;

    // 使用事务确保数据一致性
    return await this.dataSource.transaction(async (manager) => {
      const user = manager.create(User, {
        ...createUserDto,
        userId,
        tenantId,
        companyId,
        password: hashedPassword,
        createdBy: operatorId,
        updatedBy: operatorId,
      });

      const savedUser = await manager.save(user);

      if (createUserDto.roleIds && createUserDto.roleIds.length > 0) {
        const userRoles = createUserDto.roleIds.map((roleId) =>
          manager.create(UserRole, { userId: savedUser.userId, roleId }),
        );
        await manager.save(userRoles);
      }

      return this.toResponseDto(savedUser);
    });
  }

  async update(
    userId: string,
    updateUserDto: UpdateUserDto,
    operatorId: string,
  ): Promise<UserResponseDto> {
    const user = await this.findByUserId(userId);

    // 检查手机号唯一性
    if (updateUserDto.phone && updateUserDto.phone !== user.phone) {
      const existingPhone = await this.userRepository.findOne({
        where: { phone: updateUserDto.phone },
      });
      if (existingPhone && existingPhone.userId !== userId) {
        throw new ConflictException('手机号已被其他用户使用');
      }
    }

    // 检查邮箱唯一性
    if (updateUserDto.email && updateUserDto.email !== user.email) {
      const existingEmail = await this.userRepository.findOne({
        where: { email: updateUserDto.email },
      });
      if (existingEmail && existingEmail.userId !== userId) {
        throw new ConflictException('邮箱已被其他用户使用');
      }
    }

    Object.assign(user, updateUserDto);
    user.updatedBy = operatorId;

    const updatedUser = await this.userRepository.save(user);

    if (updateUserDto.roleIds !== undefined) {
      await this.assignRolesToUser(userId, updateUserDto.roleIds);
    }

    return this.toResponseDto(updatedUser);
  }

  async remove(userId: string): Promise<void> {
    const user = await this.findByUserId(userId);
    
    // 使用事务确保数据一致性
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(UserRole, { userId });
      await manager.remove(user);
    });
  }

  async findOne(userId: string): Promise<UserResponseDto> {
    const user = await this.findByUserId(userId);
    return this.toResponseDto(user);
  }

  async findAll(
    queryUserDto: QueryUserDto,
    tenantId: string,
  ): Promise<UserListResponseDto> {
    const { page = 1, pageSize = 10, ...filters } = queryUserDto;
    const skip = (page - 1) * pageSize;

    const where: any = { tenantId };

    // 修复：转义特殊字符防止SQL注入
    if (filters.username) {
      where.username = Like(`%${this.escapeLike(filters.username)}%`);
    }
    if (filters.realName) {
      where.realName = Like(`%${this.escapeLike(filters.realName)}%`);
    }
    if (filters.phone) {
      where.phone = Like(`%${this.escapeLike(filters.phone)}%`);
    }
    if (filters.email) {
      where.email = Like(`%${this.escapeLike(filters.email)}%`);
    }
    if (filters.departmentId) {
      where.departmentId = filters.departmentId;
    }
    if (filters.status !== undefined) {
      where.status = filters.status;
    }

    const [users, total] = await this.userRepository.findAndCount({
      where,
      skip,
      take: pageSize,
      order: { createdAt: 'DESC' },
    });

    // 优化：批量查询角色，避免N+1问题
    const list = await this.batchToResponseDto(users);

    return { list, total, page, pageSize };
  }

  async findByUsername(username: string): Promise<User | null> {
    return this.userRepository.findOne({ where: { username } });
  }

  async findByUserId(userId: string): Promise<User> {
    const user = await this.userRepository.findOne({ where: { userId } });
    if (!user) {
      throw new NotFoundException('用户不存在');
    }
    return user;
  }

  async changePassword(
    userId: string,
    changePasswordDto: ChangePasswordDto,
  ): Promise<void> {
    const user = await this.findByUserId(userId);

    const isPasswordValid = await bcrypt.compare(
      changePasswordDto.oldPassword,
      user.password,
    );

    if (!isPasswordValid) {
      throw new BadRequestException('旧密码不正确');
    }

    user.password = await bcrypt.hash(changePasswordDto.newPassword, 10);
    await this.userRepository.save(user);
  }

  async resetPassword(
    userId: string,
    resetPasswordDto: ResetPasswordDto,
  ): Promise<void> {
    const user = await this.findByUserId(userId);
    user.password = await bcrypt.hash(resetPasswordDto.newPassword, 10);
    await this.userRepository.save(user);
  }

  async assignRoles(
    userId: string,
    assignRolesDto: AssignRolesDto,
  ): Promise<void> {
    // 验证用户存在
    await this.findByUserId(userId);
    await this.assignRolesToUser(userId, assignRolesDto.roleIds);
  }

  async getUserRoles(userId: string): Promise<Role[]> {
    const userRoles = await this.userRoleRepository.find({
      where: { userId },
    });

    const roleIds = userRoles.map((ur) => ur.roleId);
    if (roleIds.length === 0) {
      return [];
    }

    return this.roleRepository.find({
      where: { roleId: In(roleIds) },
    });
  }

  async updateLoginInfo(userId: string, ip: string): Promise<void> {
    await this.userRepository.update(
      { userId },
      { lastLoginAt: new Date(), lastLoginIp: ip },
    );
  }

  private async assignRolesToUser(
    userId: string,
    roleIds: string[],
  ): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      await manager.delete(UserRole, { userId });

      if (roleIds.length > 0) {
        const userRoles = roleIds.map((roleId) =>
          manager.create(UserRole, { userId, roleId }),
        );
        await manager.save(userRoles);
      }
    });
  }

  private async toResponseDto(user: User): Promise<UserResponseDto> {
    const roles = await this.getUserRoles(user.userId);
    const { password, ...userWithoutPassword } = user;

    return {
      ...userWithoutPassword,
      roles: roles.map((role) => ({
        roleId: role.roleId,
        roleName: role.roleName,
        roleCode: role.roleCode,
      })),
    };
  }

  // 优化：批量查询角色，避免N+1问题
  private async batchToResponseDto(users: User[]): Promise<UserResponseDto[]> {
    if (users.length === 0) {
      return [];
    }

    const userIds = users.map((u) => u.userId);

    // 批量查询所有用户的角色关联
    const userRoles = await this.userRoleRepository.find({
      where: { userId: In(userIds) },
    });

    // 提取所有角色ID
    const roleIds = [...new Set(userRoles.map((ur) => ur.roleId))];

    // 批量查询所有角色
    const roles = roleIds.length > 0
      ? await this.roleRepository.find({
          where: { roleId: In(roleIds) },
        })
      : [];

    // 构建角色映射
    const roleMap = new Map(roles.map((r) => [r.roleId, r]));
    const userRoleMap = new Map<string, Role[]>();

    for (const ur of userRoles) {
      const role = roleMap.get(ur.roleId);
      if (role) {
        if (!userRoleMap.has(ur.userId)) {
          userRoleMap.set(ur.userId, []);
        }
        userRoleMap.get(ur.userId)!.push(role);
      }
    }

    // 组装响应数据
    return users.map((user) => {
      const { password, ...userWithoutPassword } = user;
      const userRoleList = userRoleMap.get(user.userId) || [];

      return {
        ...userWithoutPassword,
        roles: userRoleList.map((role) => ({
          roleId: role.roleId,
          roleName: role.roleName,
          roleCode: role.roleCode,
        })),
      };
    });
  }

  // 转义Like查询中的特殊字符
  private escapeLike(value: string): string {
    return value.replace(/[%_\\]/g, '\\$&');
  }
}
