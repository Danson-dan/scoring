/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 计分流水实体，对应 score_logs 表。每次加减分写入一条，撤销采用软撤销。
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('score_logs')
export class ScoreLog {
  /** 流水 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '流水 ID' })
  id: number;

  /** 房间 ID */
  @Column({ name: 'room_id', type: 'int', unsigned: true, comment: '房间 ID' })
  roomId: number;

  /** 局 ID */
  @Column({ name: 'round_id', type: 'int', unsigned: true, comment: '局 ID' })
  roundId: number;

  /** 操作人用户 ID */
  @Column({ name: 'operator_id', type: 'int', unsigned: true, comment: '操作人用户 ID' })
  operatorId: number;

  /** 目标用户 ID */
  @Column({ name: 'target_id', type: 'int', unsigned: true, comment: '目标用户 ID' })
  targetId: number;

  /** 分值变化（正数加分，负数减分） */
  @Column({ type: 'int', comment: '分值变化' })
  delta: number;

  /** 备注 */
  @Column({ length: 128, default: '', comment: '备注' })
  remark: string;

  /** 撤销时间 */
  @Column({ name: 'revoked_at', type: 'datetime', nullable: true, comment: '撤销时间' })
  revokedAt: Date | null;

  /** 撤销人用户 ID */
  @Column({ name: 'revoked_by', type: 'int', unsigned: true, nullable: true, comment: '撤销人用户 ID' })
  revokedBy: number | null;

  /** 创建时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '创建时间' })
  createdAt: Date;
}
