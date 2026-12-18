import dayjs from 'dayjs'

import { formatSeconds } from '@/utils/date'

const WEEKDAY_NAMES_FULL = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'] // 会话时间星期文案
const WEEKDAY_NAMES_SHORT = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'] // 消息时间星期文案

/** 时间值转毫秒 */
export function toTimestamp(time?: Date | number | string) {
  if (!time) {
    return 0
  }
  const timestamp = typeof time === 'number' ? time : new Date(time).getTime()
  return Number.isNaN(timestamp) ? 0 : timestamp
}

/** 消息列表时间分隔条 */
export function formatTimeTip(timestamp: number) {
  if (!timestamp) {
    return ''
  }
  const target = dayjs(timestamp)
  const now = dayjs()
  const time = target.format('HH:mm')
  if (target.isSame(now, 'day')) {
    return time
  }
  if (target.isSame(now.subtract(1, 'day'), 'day')) {
    return `昨天 ${time}`
  }
  const diffDays = now.startOf('day').diff(target.startOf('day'), 'day')
  if (diffDays >= 2 && diffDays <= 6) {
    return `${WEEKDAY_NAMES_SHORT[target.day()]} ${time}`
  }
  return target.format('MM-DD HH:mm')
}

/** 会话列表时间 */
export function formatConversationTime(timestamp?: number) {
  if (!timestamp) {
    return ''
  }
  const target = dayjs(timestamp)
  const now = dayjs()
  if (target.isSame(now, 'day')) {
    return target.format('HH:mm')
  }
  if (target.isSame(now.subtract(1, 'day'), 'day')) {
    return `昨天 ${target.format('HH:mm')}`
  }
  const diffDays = now.startOf('day').diff(target.startOf('day'), 'day')
  if (diffDays >= 2 && diffDays <= 6) {
    return WEEKDAY_NAMES_FULL[target.day()]
  }
  return target.year() === now.year() ? target.format('MM/DD') : target.format('YYYY/MM/DD')
}

/** 历史消息搜索时间 */
export function formatHistoryTime(timestamp: number) {
  if (!timestamp) {
    return ''
  }
  const target = dayjs(timestamp)
  return target.year() === dayjs().year()
    ? target.format('M月D日 HH:mm')
    : target.format('YYYY年M月D日 HH:mm')
}

/** 合并消息详情时间 */
export function formatMergeItemTime(timestamp: number) {
  return timestamp ? dayjs(timestamp).format('MM-DD HH:mm') : ''
}

/** 格式化 RTC 通话时长（秒）：不足 1 小时为 mm:ss，满 1 小时为 h:mm:ss；空值返回空串 */
export function formatCallDuration(seconds?: number | null) {
  if (seconds === undefined || seconds === null || Number.isNaN(seconds)) {
    return ''
  }
  const total = Math.max(0, Math.floor(seconds))
  if (total < 3600) {
    return formatSeconds(total)
  }
  const minutes = Math.floor((total % 3600) / 60)
  const remainSeconds = total % 60
  return `${Math.floor(total / 3600)}:${String(minutes).padStart(2, '0')}:${String(remainSeconds).padStart(2, '0')}`
}

/** 接通到结束的通话时长；任一时间缺失、无法解析或结束早于接通时返回空串 */
export function resolveCallDuration(acceptTime?: Date | number | string, endTime?: Date | number | string) {
  if (!acceptTime || !endTime) {
    return ''
  }
  const seconds = Math.floor((new Date(endTime).getTime() - new Date(acceptTime).getTime()) / 1000)
  return seconds >= 0 ? formatCallDuration(seconds) : ''
}
