import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('role_permission')
@Index(['roleId', 'permissionId'], { unique: true })
export class RolePermission {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'role_id', length: 50 })
  @Index()
  roleId: string;

  @Column({ name: 'permission_id', length: 50 })
  @Index()
  permissionId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
