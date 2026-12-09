/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 登录用户上下文类型定义，区分小程序用户与后台管理员
 */

/** 登录身份类型 */
export type AuthUserType = 'user' | 'admin';

/** JWT 解析后的登录用户信息 */
export interface AuthUser {
  /** 用户 ID 或管理员 ID */
  id: number;
  /** 身份类型 */
  type: AuthUserType;
}
