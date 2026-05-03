import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  UpdateDateColumn,
  Index,
} from 'typeorm';

@Entity('menu')
export class Menu {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'tenant_id', length: 50 })
  @Index()
  tenantId: string;

  @Column({ name: 'menu_id', length: 50, unique: true })
  menuId: string;

  @Column({ name: 'parent_id', length: 50, nullable: true })
  @Index()
  parentId: string;

  @Column({ name: 'menu_name', length: 100 })
  menuName: string;

  @Column({ name: 'menu_code', length: 100 })
  @Index()
  menuCode: string;

  @Column({ name: 'menu_type', length: 20, comment: 'DIRECTORY/MENU/BUTTON' })
  menuType: string;

  @Column({ name: 'menu_path', length: 200, nullable: true })
  menuPath: string;

  @Column({ name: 'component_path', length: 200, nullable: true })
  componentPath: string;

  @Column({ name: 'icon', length: 100, nullable: true })
  icon: string;

  @Column({ name: 'sort_order', type: 'int', default: 0 })
  sortOrder: number;

  @Column({ name: 'is_external', type: 'tinyint', default: 0, comment: '0-否 1-是' })
  isExternal: number;

  @Column({ name: 'is_cache', type: 'tinyint', default: 1, comment: '0-否 1-是' })
  isCache: number;

  @Column({ name: 'is_visible', type: 'tinyint', default: 1, comment: '0-隐藏 1-显示' })
  isVisible: number;

  @Column({ name: 'permission_code', length: 100, nullable: true })
  permissionCode: string;

  @Column({ type: 'text', nullable: true })
  remark: string;

  @Column({ type: 'tinyint', default: 1, comment: '0-禁用 1-启用' })
  status: number;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;

  @UpdateDateColumn({ name: 'updated_at' })
  updatedAt: Date;
}
