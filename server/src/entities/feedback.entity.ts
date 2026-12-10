/**
 * @Author: Danson zheng
 * @Date: 2026-12-10
 * @Description: 意见反馈实体，记录用户提交的意见建议与管理员回复
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('feedbacks')
export class Feedback {
  /** 反馈 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '反馈 ID' })
  id: number;

  /** 提交用户 ID */
  @Column({ name: 'user_id', type: 'int', unsigned: true, comment: '提交用户 ID' })
  userId: number;

  /** 意见内容 */
  @Column({ length: 1000, comment: '意见内容' })
  content: string;

  /** 状态：PENDING 待处理，REPLIED 已回复 */
  @Column({ length: 16, default: 'PENDING', comment: '状态：PENDING 待处理，REPLIED 已回复' })
  status: string;

  /** 管理员回复内容 */
  @Column({ length: 1000, default: '', comment: '管理员回复' })
  reply: string;

  /** 回复管理员 ID */
  @Column({ name: 'replied_by', type: 'int', unsigned: true, nullable: true, comment: '回复管理员 ID' })
  repliedBy: number | null;

  /** 回复时间 */
  @Column({ name: 'replied_at', type: 'datetime', nullable: true, comment: '回复时间' })
  repliedAt: Date | null;

  /** 提交时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '提交时间' })
  createdAt: Date;

  /** 更新时间 */
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', comment: '更新时间' })
  updatedAt: Date;
}
