/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 对局记录实体，对应 game_records 表。每局结束归档一条，支持房主或管理员全局删除。
 */
import { Column, CreateDateColumn, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('game_records')
export class GameRecord {
  /** 记录 ID */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '记录 ID' })
  id: number;

  /** 房间 ID */
  @Column({ name: 'room_id', type: 'int', unsigned: true, comment: '房间 ID' })
  roomId: number;

  /** 局 ID */
  @Column({ name: 'round_id', type: 'int', unsigned: true, comment: '局 ID' })
  roundId: number;

  /** 房主用户 ID */
  @Column({ name: 'owner_id', type: 'int', unsigned: true, comment: '房主用户 ID' })
  ownerId: number;

  /** 房间码快照 */
  @Column({ name: 'room_code', type: 'char', length: 6, comment: '房间码快照' })
  roomCode: string;

  /** 房间名称快照 */
  @Column({ name: 'room_name', length: 64, default: '', comment: '房间名称快照' })
  roomName: string;

  /** 参与人数快照 */
  @Column({ name: 'member_count', type: 'int', default: 0, comment: '参与人数快照' })
  memberCount: number;

  /** 本局开始时间 */
  @Column({ name: 'started_at', type: 'datetime', comment: '本局开始时间' })
  startedAt: Date;

  /** 本局结束时间 */
  @Column({ name: 'ended_at', type: 'datetime', comment: '本局结束时间' })
  endedAt: Date;

  /** 全局删除时间（房主或管理员操作） */
  @Column({ name: 'deleted_at', type: 'datetime', nullable: true, comment: '全局删除时间' })
  deletedAt: Date | null;

  /** 全局删除操作人 ID */
  @Column({ name: 'deleted_by', type: 'int', unsigned: true, nullable: true, comment: '全局删除操作人 ID' })
  deletedBy: number | null;

  /** 创建时间 */
  @CreateDateColumn({ name: 'created_at', type: 'datetime', comment: '创建时间' })
  createdAt: Date;
}
