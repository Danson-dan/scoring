/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 房间成员实体，对应 room_members 表。记录房间累计分与离开结算快照。
 */
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('room_members')
export class RoomMember {
  /** 主键 */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '主键' })
  id: number;

  /** 房间 ID */
  @Column({ name: 'room_id', type: 'int', unsigned: true, comment: '房间 ID' })
  roomId: number;

  /** 用户 ID */
  @Column({ name: 'user_id', type: 'int', unsigned: true, comment: '用户 ID' })
  userId: number;

  /** 房间累计分 */
  @Column({ name: 'room_total', type: 'int', default: 0, comment: '房间累计分' })
  roomTotal: number;

  /** 状态：IN 在房，LEFT 已结算离开 */
  @Column({ length: 16, default: 'IN', comment: '状态：IN/LEFT' })
  status: string;

  /** 加入时间 */
  @Column({ name: 'joined_at', type: 'datetime', comment: '加入时间' })
  joinedAt: Date;

  /** 结算离开时间 */
  @Column({ name: 'settled_at', type: 'datetime', nullable: true, comment: '结算离开时间' })
  settledAt: Date | null;

  /** 离开时的结算分快照 */
  @Column({ name: 'settle_score', type: 'int', nullable: true, comment: '离开时的结算分快照' })
  settleScore: number | null;
}
