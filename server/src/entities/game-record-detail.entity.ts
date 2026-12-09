/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局明细实体，对应 game_record_details 表。每人对局结果一条，支持个人隐藏。
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('game_record_details')
export class GameRecordDetail {
  /** 主键 */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '主键' })
  id: number;

  /** 对局记录 ID */
  @Column({ name: 'record_id', type: 'int', unsigned: true, comment: '对局记录 ID' })
  recordId: number;

  /** 用户 ID */
  @Column({ name: 'user_id', type: 'int', unsigned: true, comment: '用户 ID' })
  userId: number;

  /** 昵称快照 */
  @Column({ length: 64, default: '', comment: '昵称快照' })
  nickname: string;

  /** 头像快照 */
  @Column({ length: 512, default: '', comment: '头像快照' })
  avatar: string;

  /** 本局最终分数 */
  @Column({ type: 'int', default: 0, comment: '本局最终分数' })
  score: number;

  /** 结果：1 胜，0 平，-1 负 */
  @Column({ type: 'tinyint', default: 0, comment: '结果：1 胜，0 平，-1 负' })
  result: number;

  /** 用户个人隐藏时间 */
  @Column({ name: 'hidden_at', type: 'datetime', nullable: true, comment: '用户个人隐藏时间' })
  hiddenAt: Date | null;

  /** 创建时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '创建时间' })
  createdAt: Date;
}
