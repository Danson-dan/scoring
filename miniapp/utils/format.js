/**
 * @Author: Danson zheng
 * @Date: 2026-12-09
 * @Description: 通用格式化工具，统一时间、分数、昵称首字与状态文案
 */

/** 数字补零 */
function pad(value) {
  return value < 10 ? `0${value}` : String(value);
}

/** 格式化时间，withYear 为 true 时显示年份 */
function formatTime(input, withYear) {
  if (!input) {
    return '';
  }
  const date = input instanceof Date ? input : new Date(input);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const datePart = withYear
    ? `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
    : `${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
  return `${datePart} ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** 分数带符号展示 */
function signScore(value) {
  const score = Number(value) || 0;
  return score > 0 ? `+${score}` : String(score);
}

/** 取昵称首字作为头像占位 */
function initialOf(name) {
  const text = String(name || '').trim();
  return text ? text.slice(0, 1) : '友';
}

/** 房间状态文案 */
function roomStatusText(status) {
  const map = {
    WAITING: '等待开局',
    PLAYING: '计分中',
    CLOSED: '已结束',
  };
  return map[status] || '未知状态';
}

/** 对局结果文案 */
function resultText(result) {
  if (Number(result) === 1) {
    return '胜';
  }
  if (Number(result) === -1) {
    return '负';
  }
  return '平';
}

module.exports = {
  formatTime,
  signScore,
  initialOf,
  roomStatusText,
  resultText,
};
