/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 业务状态常量定义，统一房间、成员、局的状态取值，避免魔法字符串
 */

/** 房间状态 */
export const ROOM_STATUS = {
  /** 待开局（可加入、可离开） */
  WAITING: 'WAITING',
  /** 进行中（有进行中的局） */
  PLAYING: 'PLAYING',
  /** 已结束 */
  CLOSED: 'CLOSED',
} as const;

/** 房间成员状态 */
export const MEMBER_STATUS = {
  /** 在房 */
  IN: 'IN',
  /** 已结算离开 */
  LEFT: 'LEFT',
} as const;

/** 局状态 */
export const ROUND_STATUS = {
  /** 进行中 */
  PLAYING: 'PLAYING',
  /** 已归档 */
  ARCHIVED: 'ARCHIVED',
} as const;

/** 对局结果 */
export const RECORD_RESULT = {
  /** 胜 */
  WIN: 1,
  /** 平 */
  DRAW: 0,
  /** 负 */
  LOSE: -1,
} as const;

/** 意见反馈状态 */
export const FEEDBACK_STATUS = {
  /** 待处理 */
  PENDING: 'PENDING',
  /** 已回复 */
  REPLIED: 'REPLIED',
} as const;
