/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台管理员实体，对应 admin_users 表
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('admin_users')
export class AdminUser {
  /** 管理员 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '管理员 ID' })
  id: number;

  /** 登录账号 */
  @Column({ length: 32, unique: true, comment: '登录账号' })
  username: string;

  /** 密码哈希（bcrypt） */
  @Column({ name: 'password_hash', length: 100, comment: '密码哈希' })
  passwordHash: string;

  /** 管理员昵称 */
  @Column({ length: 32, default: '', comment: '管理员昵称' })
  nickname: string;

  /** 状态：1 正常，0 禁用 */
  @Column({ type: 'tinyint', default: 1, comment: '状态：1 正常，0 禁用' })
  status: number;

  /** 创建时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '创建时间' })
  createdAt: Date;

  /** 更新时间 */
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', comment: '更新时间' })
  updatedAt: Date;
}
