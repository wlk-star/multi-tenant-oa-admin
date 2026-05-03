import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('role')
export class Role {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'tenant_id', length: 50 })
  @Index()
  tenantId: string;

  @Column({ name: 'role_id', length: 50, unique: true })
  roleId: string;

  @Column({ name: 'role_name', length: 100 })
  roleName: string;

  @Column({ name: 'role_code', length: 50 })
  @Index()
  roleCode: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({ type: 'tinyint', default: 1, comment: '0-禁用 1-启用' })
  status: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
