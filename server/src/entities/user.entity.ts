/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 微信用户实体，对应 users 表
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('users')
export class User {
  /** 用户 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '用户 ID' })
  id: number;

  /** 微信 openid，登录唯一标识 */
  @Column({ length: 64, unique: true, comment: '微信 openid' })
  openid: string;

  /** 昵称 */
  @Column({ length: 64, default: '', comment: '昵称' })
  nickname: string;

  /** 头像地址 */
  @Column({ length: 512, default: '', comment: '头像地址' })
  avatar: string;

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
