import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'
import dayjs from 'dayjs'

import { formatDate } from '@/utils/date'

/** 构建凭证字选择项 */
export function buildFmsVoucherWordOptions(words: FmsVoucherWordRespVO[]) {
  return words.map(item => ({ label: item.name, value: item.id! }))
}

/** 构建科目选择项，可按编码排序 */
export function buildFmsSubjectOptions<T extends { id?: number, code: string, name: string }>(subjects: T[], sortByCode = false) {
  const source = sortByCode
    ? [...subjects].sort((a, b) => a.code.localeCompare(b.code))
    : subjects
  return source.map(item => ({ label: `${item.code} ${item.name}`, value: item.id! }))
}

/** 格式化科目展示名称（编码 + 名称 + 辅助核算） */
export function formatFmsSubjectDisplay(
  code?: string,
  name?: string,
  auxiliaryNames: (string | undefined)[] = [],
): string {
  if (!code && !name) {
    return ''
  }
  const names = auxiliaryNames.filter(Boolean)
  return `${code || ''} ${name || ''}${names.length ? ` / ${names.join('、')}` : ''}`
}

/** 格式化会计期间文案，例如 2025年第01期 至 2025年第03期 */
export function formatFmsPeriodLabel(startMonth: string, endMonth: string): string {
  const startLabel = formatDate(`${startMonth}-01`, 'YYYY年第MM期')
  const endLabel = formatDate(`${endMonth}-01`, 'YYYY年第MM期')
  return startLabel === endLabel ? startLabel : `${startLabel} 至 ${endLabel}`
}

/** 解析会计期间为 picker 值（YYYY-MM → 时间戳） */
export function parseFmsMonth(month?: string): number | '' {
  if (!month) {
    return ''
  }
  const date = dayjs(`${month}-01`)
  return date.isValid() ? date.valueOf() : ''
}

/** 格式化 picker 时间戳为会计期间（YYYY-MM） */
export function formatFmsMonth(value?: number | string): string {
  if (!value) {
    return ''
  }
  const date = dayjs(value)
  return date.isValid() ? date.format('YYYY-MM') : ''
}

/** 格式化账套启用期间（yyyyMM 数字或日期时间 → YYYY-MM） */
export function formatFmsStartTime(value?: Date | number | string | null): string {
  if (!value) {
    return ''
  }
  const text = String(value)
  if (/^\d{6}$/.test(text)) {
    return `${text.slice(0, 4)}-${text.slice(4)}`
  }
  const date = dayjs(value)
  return date.isValid() ? date.format('YYYY-MM') : ''
}
