import type { DecimalValue } from '@/utils/number'
import { formatYuan } from '@/utils/number'

/** 格式化财务金额（两位小数、千分位；缺值留白，0 显示 0.00） */
export function formatFmsAmount(value?: DecimalValue): string {
  return formatYuan(value, 2, true)
}
