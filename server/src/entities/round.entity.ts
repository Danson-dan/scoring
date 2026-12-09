/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 局实体，对应 rounds 表。房间内每开一局生成一条记录。
 */
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('rounds')
export class Round {
  /** 局 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '局 ID' })
  id: number;

  /** 房间 ID */
  @Column({ name: 'room_id', type: 'int', unsigned: true, comment: '房间 ID' })
  roomId: number;

  /** 局序号（房间内从 1 递增） */
  @Column({ name: 'round_no', type: 'int', comment: '局序号' })
  roundNo: number;

  /** 状态：PLAYING 进行中，ARCHIVED 已归档 */
  @Column({ length: 16, default: 'PLAYING', comment: '状态：PLAYING/ARCHIVED' })
  status: string;

  /** 开始时间 */
  @Column({ name: 'started_at', type: 'datetime', comment: '开始时间' })
  startedAt: Date;

  /** 结束时间 */
  @Column({ name: 'ended_at', type: 'datetime', nullable: true, comment: '结束时间' })
  endedAt: Date | null;
}
