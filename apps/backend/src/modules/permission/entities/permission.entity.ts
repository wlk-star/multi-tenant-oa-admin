import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('permission')
export class Permission {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'tenant_id', length: 50 })
  @Index()
  tenantId: string;

  @Column({ name: 'permission_id', length: 50, unique: true })
  permissionId: string;

  @Column({ name: 'permission_name', length: 100 })
  permissionName: string;

  @Column({ name: 'permission_code', length: 100 })
  @Index()
  permissionCode: string;

  @Column({ type: 'text', nullable: true })
  description: string;

  @Column({
    name: 'resource_type',
    length: 20,
    comment: 'API/MENU/BUTTON',
  })
  resourceType: string;

  @Column({ name: 'resource_path', length: 200, nullable: true })
  resourcePath: string;

  @Column({
    name: 'request_method',
    length: 10,
    nullable: true,
    comment: 'GET/POST/PUT/DELETE',
  })
  requestMethod: string;

  @Column({ type: 'tinyint', default: 1, comment: '0-禁用 1-启用' })
  status: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
