/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 通用格式化工具
 */
import dayjs from 'dayjs';

/** 格式化日期时间 */
export function formatDateTime(value) {
  if (!value) {
    return '—';
  }
  const date = dayjs(value);
  return date.isValid() ? date.format('YYYY-MM-DD HH:mm') : '—';
}

/** 取昵称首字，用于头像占位 */
export function initialOf(name) {
  const text = String(name || '').trim();
  return text ? text.slice(0, 1) : '用';
}
