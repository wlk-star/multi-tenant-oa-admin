import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Menu } from '../../modules/menu/entities/menu.entity';
import { Permission } from '../../modules/permission/entities/permission.entity';
import { Role } from '../../modules/permission/entities/role.entity';
import { RolePermission } from '../../modules/permission/entities/role-permission.entity';
import { UserRole } from '../../modules/permission/entities/user-role.entity';
import { User } from '../../modules/user/entities/user.entity';
import { DevelopmentSeedService } from './development-seed.service';

@Module({
  imports: [
    ConfigModule,
    TypeOrmModule.forFeature([
      User,
      Role,
      Permission,
      UserRole,
      RolePermission,
      Menu,
    ]),
  ],
  providers: [DevelopmentSeedService],
})
export class DevelopmentSeedModule {}
