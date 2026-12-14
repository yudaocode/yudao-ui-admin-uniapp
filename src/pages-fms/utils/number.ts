import type { DecimalValue } from '@/utils/number'
import { formatDecimalValue, formatYuan } from '@/utils/number'

/** 格式化财务金额（两位小数、千分位；缺值留白，0 显示 0.00） */
export function formatFmsAmount(value?: DecimalValue): string {
  return formatYuan(value, 2, true)
}

/** 格式化借贷发生额（未发生的一侧以 0 或空值表示，留白） */
export function formatFmsEntryAmount(value?: DecimalValue): string {
  if (value === null || value === undefined || value === '' || Number(value) === 0) {
    return ''
  }
  return formatFmsAmount(value)
}

/** 格式化单价（千分位，最少两位、最多六位小数；缺值留白） */
export function formatFmsUnitPrice(value?: DecimalValue): string {
  return formatDecimalValue(value, 6, { trimTrailingZeros: true, minFractionDigits: 2, useGrouping: true })
}

/** 格式化数量（千分位，最多四位小数、去尾零；未启用数量核算或缺值时留白） */
export function formatFmsQuantity(value?: DecimalValue, enabled = true): string {
  return enabled ? formatDecimalValue(value, 4, { trimTrailingZeros: true, useGrouping: true }) : ''
}

/** 格式化汇率（不分组，最少两位、最多六位小数；缺值按 0） */
export function formatFmsExchangeRate(value?: DecimalValue): string {
  return formatDecimalValue(value ?? 0, 6, { trimTrailingZeros: true, minFractionDigits: 2 })
}

/** 格式化科目余额（带方向；缺值按 0） */
export function formatFmsSubjectBalance(value?: DecimalValue, direction?: string): string {
  return `${direction ? `${direction} ` : ''}${formatFmsAmount(value ?? 0)}`
}

const UPPERCASE_DIGITS = ['零', '壹', '贰', '叁', '肆', '伍', '陆', '柒', '捌', '玖']
const INTEGER_UNITS = ['', '拾', '佰', '仟'] // 四位内单位
const GROUP_UNITS = ['', '万', '亿', '兆'] // 分组单位

/** 格式化四位整数分组的中文大写 */
function formatIntegerGroup(value: number): string {
  let result = ''
  let zeroPending = false
  for (let position = 3; position >= 0; position--) {
    const unitValue = 10 ** position
    const digit = Math.floor(value / unitValue) % 10
    if (digit === 0) {
      if (result && value % unitValue > 0) {
        zeroPending = true
      }
      continue
    }
    if (zeroPending) {
      result += UPPERCASE_DIGITS[0]
    }
    result += `${UPPERCASE_DIGITS[digit]}${INTEGER_UNITS[position]}`
    zeroPending = false
  }
  return result
}

/** 格式化整数金额的中文大写 */
function formatIntegerAmount(value: number): string {
  const groups: number[] = []
  let remainingValue = value
  while (remainingValue > 0) {
    groups.unshift(remainingValue % 10000)
    remainingValue = Math.floor(remainingValue / 10000)
  }

  let result = ''
  let zeroPending = false
  groups.forEach((group, index) => {
    if (group === 0) {
      if (result) {
        zeroPending = true
      }
      return
    }
    if (result && (zeroPending || group < 1000)) {
      result += UPPERCASE_DIGITS[0]
    }
    result += `${formatIntegerGroup(group)}${GROUP_UNITS[groups.length - index - 1]}`
    zeroPending = false
  })
  return result
}

/** 格式化金额的中文大写 */
export function formatFmsUppercaseMoney(value: number): string {
  if (!Number.isFinite(value)) {
    return ''
  }
  const amountInCents = Math.round(Math.abs(value) * 100)
  if (amountInCents === 0) {
    return '零元整'
  }

  const integerAmount = Math.floor(amountInCents / 100)
  const jiao = Math.floor((amountInCents % 100) / 10)
  const fen = amountInCents % 10
  let result = integerAmount ? `${formatIntegerAmount(integerAmount)}元` : ''
  if (jiao === 0 && fen === 0) {
    result += '整'
  } else {
    if (jiao > 0) {
      result += `${UPPERCASE_DIGITS[jiao]}角`
    } else if (integerAmount > 0 && fen > 0) {
      result += UPPERCASE_DIGITS[0]
    }
    if (fen > 0) {
      result += `${UPPERCASE_DIGITS[fen]}分`
    }
  }
  return value < 0 ? `负${result}` : result
}
