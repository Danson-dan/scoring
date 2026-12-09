/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 内置默认头像常量与随机分配工具
 */

/** 内置默认头像路径（由服务端 /static/avatars/ 提供） */
export const DEFAULT_AVATARS = [
  '/static/avatars/avatar-1.png',
  '/static/avatars/avatar-2.png',
  '/static/avatars/avatar-3.png',
  '/static/avatars/avatar-4.png',
  '/static/avatars/avatar-5.png',
  '/static/avatars/avatar-6.png',
] as const;

/** 随机获取一个内置默认头像 */
export function pickDefaultAvatar(): string {
  const index = Math.floor(Math.random() * DEFAULT_AVATARS.length);
  return DEFAULT_AVATARS[index];
}
