import {
  Entity,
  Column,
  PrimaryGeneratedColumn,
  CreateDateColumn,
  Index,
} from 'typeorm';

@Entity('user_role')
@Index(['userId', 'roleId'], { unique: true })
export class UserRole {
  @PrimaryGeneratedColumn('increment', { type: 'bigint' })
  id: string;

  @Column({ name: 'user_id', length: 50 })
  @Index()
  userId: string;

  @Column({ name: 'role_id', length: 50 })
  @Index()
  roleId: string;

  @CreateDateColumn({ name: 'created_at' })
  createdAt: Date;
}
