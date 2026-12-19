import type { DecimalValue } from '@/utils/number'
import { formatCount, formatDecimal, formatYuan, sumNumberValue, toFiniteNumber } from '@/utils/number'

export type InputNumberValue = number | string | undefined

export const QUANTITY_PRECISION = 2 // 数量小数位
export const PRICE_PRECISION = 2 // 金额小数位
export const WEIGHT_PRECISION = 3 // 重量小数位
export const DIMENSION_PRECISION = 1 // 长宽高小数位

/** 是否未填写：0 是有效值 */
function isNullOrUndefined(value: unknown) {
  return value === null || value === undefined
}

/** 格式化数量（WMS 保留两位） */
export function formatQuantity(value?: number | string | null) {
  return formatCount(value, QUANTITY_PRECISION)
}

/** 金额四舍五入 */
export function roundPrice(value: number) {
  return Number.isFinite(value) ? Number(value.toFixed(PRICE_PRECISION)) : undefined
}

/** 亏损数字样式 */
export function getLossClass(value?: number | string | null) {
  const decimalValue = toFiniteNumber(value)
  return decimalValue !== undefined && decimalValue < 0 ? 'text-red-500' : ''
}

/** 数量 * 单价，计算金额 */
export function multiplyPrice(quantity?: DecimalValue, price?: DecimalValue) {
  const quantityValue = toFiniteNumber(quantity)
  const priceValue = toFiniteNumber(price)
  if (quantityValue === undefined || priceValue === undefined) {
    return undefined
  }
  return roundPrice(quantityValue * priceValue)
}

/** 金额 / 数量，反算单价 */
export function dividePrice(totalPrice?: DecimalValue, quantity?: DecimalValue) {
  const totalPriceValue = toFiniteNumber(totalPrice)
  const quantityValue = toFiniteNumber(quantity)
  if (totalPriceValue === undefined || !quantityValue) {
    return undefined
  }
  return roundPrice(totalPriceValue / quantityValue)
}

/** 汇总数量 */
export function sumQuantity<T>(list: T[], getter: (item: T) => DecimalValue) {
  return sumNumberValue(list, getter)
}

/** 汇总金额 */
export function sumPrice<T>(list: T[], getter: (item: T) => DecimalValue) {
  return sumNumberValue(list, getter)
}

/** 格式化汇总数量 */
export function formatSumQuantity<T>(list: T[], getter: (item: T) => DecimalValue) {
  return formatQuantity(sumQuantity(list, getter))
}

/** 格式化汇总金额 */
export function formatSumPrice<T>(list: T[], getter: (item: T) => DecimalValue) {
  return formatYuan(sumPrice(list, getter), PRICE_PRECISION)
}

/** 格式化重量 */
export function formatWeight(value?: number | string | null) {
  return formatDecimal(value, WEIGHT_PRECISION)
}

/** 格式化长宽高 */
export function formatDimension(value?: number | string | null) {
  return formatDecimal(value, DIMENSION_PRECISION)
}

/** 格式化长宽高组合 */
export function formatDimensionText(
  length?: number | string | null,
  width?: number | string | null,
  height?: number | string | null,
) {
  if (!isNullOrUndefined(length) && !isNullOrUndefined(width) && !isNullOrUndefined(height)) {
    return [formatDimension(length), formatDimension(width), formatDimension(height)].join(' * ')
  }
  return [
    !isNullOrUndefined(length) ? `长：${formatDimension(length)}` : undefined,
    !isNullOrUndefined(width) ? `宽：${formatDimension(width)}` : undefined,
    !isNullOrUndefined(height) ? `高：${formatDimension(height)}` : undefined,
  ].filter(Boolean).join(' ')
}
