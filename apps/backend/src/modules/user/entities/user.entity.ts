import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('user')
export class User {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'tenant_id', length: 50 })
  @Index()
  tenantId: string;

  @Column({ name: 'company_id', length: 50 })
  @Index()
  companyId: string;

  @Column({ name: 'user_id', length: 50, unique: true })
  userId: string;

  @Column({ length: 50, unique: true })
  username: string;

  @Column({ length: 255 })
  password: string;

  @Column({ name: 'real_name', length: 50, nullable: true })
  realName: string;

  @Column({ length: 20, nullable: true })
  @Index()
  phone: string;

  @Column({ length: 100, nullable: true })
  @Index()
  email: string;

  @Column({ type: 'tinyint', nullable: true, comment: '0-女 1-男 2-其他' })
  gender: number;

  @Column({ length: 255, nullable: true })
  avatar: string;

  @Column({ name: 'department_id', length: 50, nullable: true })
  @Index()
  departmentId: string;

  @Column({ name: 'position', length: 100, nullable: true })
  position: string;

  @Column({ type: 'tinyint', default: 1, comment: '0-禁用 1-启用' })
  status: number;

  @Column({ name: 'last_login_at', type: 'datetime', nullable: true })
  lastLoginAt: Date;

  @Column({ name: 'last_login_ip', length: 50, nullable: true })
  lastLoginIp: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;

  @Column({ name: 'created_by', length: 50, nullable: true })
  createdBy: string;

  @Column({ name: 'updated_by', length: 50, nullable: true })
  updatedBy: string;
}
