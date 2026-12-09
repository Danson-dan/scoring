/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 局成员实体，对应 round_members 表。记录每局参与成员与局内分数。
 */
import { Column, Entity, PrimaryGeneratedColumn } from 'typeorm';

@Entity('round_members')
export class RoundMember {
  /** 主键 */
  @PrimaryGeneratedColumn({ type: 'int', unsigned: true, comment: '主键' })
  id: number;

  /** 局 ID */
  @Column({ name: 'round_id', type: 'int', unsigned: true, comment: '局 ID' })
  roundId: number;

  /** 房间 ID */
  @Column({ name: 'room_id', type: 'int', unsigned: true, comment: '房间 ID' })
  roomId: number;

  /** 用户 ID */
  @Column({ name: 'user_id', type: 'int', unsigned: true, comment: '用户 ID' })
  userId: number;

  /** 本局分数 */
  @Column({ name: 'round_score', type: 'int', default: 0, comment: '本局分数' })
  roundScore: number;
}
