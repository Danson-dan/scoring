/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 后台操作日志实体，对应 admin_logs 表
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('admin_logs')
export class AdminLog {
  /** 日志 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '日志 ID' })
  id: number;

  /** 管理员 ID */
  @Column({ name: 'admin_id', type: 'int', unsigned: true, comment: '管理员 ID' })
  adminId: number;

  /** 操作类型 */
  @Column({ length: 64, comment: '操作类型' })
  action: string;

  /** 操作详情 */
  @Column({ length: 512, default: '', comment: '操作详情' })
  detail: string;

  /** 操作 IP */
  @Column({ length: 64, default: '', comment: '操作 IP' })
  ip: string;

  /** 操作时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '操作时间' })
  createdAt: Date;
}
