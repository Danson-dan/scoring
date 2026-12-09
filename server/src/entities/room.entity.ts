/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间实体，对应 rooms 表。房间长期存续，内部可包含多局。
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn, UpdateDateColumn } from 'typeorm';

@Entity('rooms')
export class Room {
  /** 房间 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '房间 ID' })
  id: number;

  /** 6 位数字房间码 */
  @Column({ name: 'room_code', type: 'char', length: 6, unique: true, comment: '6 位数字房间码' })
  roomCode: string;

  /** 房主用户 ID */
  @Column({ name: 'owner_id', type: 'int', unsigned: true, comment: '房主用户 ID' })
  ownerId: number;

  /** 房间名称 */
  @Column({ length: 64, default: '计分房间', comment: '房间名称' })
  name: string;

  /** 状态：WAITING 待开局，PLAYING 进行中，CLOSED 已结束 */
  @Column({ length: 16, default: 'WAITING', comment: '状态：WAITING/PLAYING/CLOSED' })
  status: string;

  /** 当前局序号 */
  @Column({ name: 'current_round_no', type: 'int', default: 0, comment: '当前局序号' })
  currentRoundNo: number;

  /** 房间结束时间 */
  @Column({ name: 'closed_at', type: 'datetime', nullable: true, comment: '房间结束时间' })
  closedAt: Date | null;

  /** 创建时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '创建时间' })
  createdAt: Date;

  /** 更新时间 */
  @UpdateDateColumn({ name: 'updated_at', type: 'datetime', comment: '更新时间' })
  updatedAt: Date;
}
