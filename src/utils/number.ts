import { isEmptyValue } from './is'

export type DecimalValue = number | string | null | undefined

interface FormatDecimalValueOptions {
  trimTrailingZeros?: boolean
  minFractionDigits?: number // 去尾零时至少保留的小数位
  useGrouping?: boolean
  fallback?: string
}

/** 转换为数字（空值 / 非数字回退 0） */
export function toNumber(value: unknown) {
  if (isEmptyValue(value)) {
    return 0
  }
  const numberValue = Number(value)
  return Number.isNaN(numberValue) ? 0 : numberValue
}

/** 转换为有限数字（空值 / 非有限数字回退 undefined） */
export function toFiniteNumber(value: unknown) {
  if (isEmptyValue(value)) {
    return undefined
  }
  const numberValue = Number(value)
  return Number.isFinite(numberValue) ? numberValue : undefined
}

/** 判断是否为有限数字值 */
export function isFiniteNumberValue(value: unknown) {
  return toFiniteNumber(value) !== undefined
}

/** 转换为可选数字（空值 / 非有限数字回退 undefined） */
export function toOptionalNumber(value: unknown) {
  return toFiniteNumber(value)
}

/** 按指定精度四舍五入 */
export function roundDecimal(value: number, precision: number) {
  return Number(value.toFixed(precision))
}

/** 按指定精度四舍五入数字值（空值 / 非有限数字回退 0） */
export function roundDecimalValue(value: unknown, precision: number) {
  const numberValue = toFiniteNumber(value)
  return numberValue === undefined ? 0 : roundDecimal(numberValue, precision)
}

/** 两个数字值相乘并按指定精度四舍五入 */
export function multiplyDecimalValue(value: DecimalValue, multiplier: DecimalValue, precision: number) {
  const numberValue = toFiniteNumber(value)
  const multiplierValue = toFiniteNumber(multiplier)
  if (numberValue === undefined || multiplierValue === undefined) {
    return undefined
  }
  return roundDecimalValue(numberValue * multiplierValue, precision)
}

/** 计算百分比数字值并按指定精度四舍五入 */
export function calculatePercentValue(value: DecimalValue, percent: DecimalValue, precision: number) {
  const numberValue = toFiniteNumber(value)
  if (numberValue === undefined) {
    return undefined
  }
  return roundDecimalValue(numberValue * toNumber(percent) / 100, precision)
}

/** 按模块的非标规则格式化数字值（去尾零、最少小数位、千分位）；缺值和非法值返回 fallback（默认留白） */
export function formatDecimalValue(value: unknown, precision: number, options: FormatDecimalValueOptions = {}) {
  const formatted = formatDecimalText(value, normalizeDigits(precision, 0), options.useGrouping === true)
  if (!formatted) {
    return options.fallback ?? ''
  }
  if (!options.trimTrailingZeros || !formatted.includes('.')) {
    return formatted
  }
  const [integer, fraction] = formatted.split('.')
  const keptFraction = fraction.replace(/0+$/, '').padEnd(Math.min(options.minFractionDigits ?? 0, fraction.length), '0')
  return keptFraction ? `${integer}.${keptFraction}` : integer
}

/** 汇总数字值（空值 / 非有限数字按 0 忽略） */
export function sumNumberValue<T>(list: T[], getter: (item: T) => unknown) {
  return list.reduce((sum, item) => {
    const numberValue = toFiniteNumber(getter(item))
    return numberValue === undefined ? sum : sum + numberValue
  }, 0)
}

/** 格式化数字展示：空值显示 0，非数字留白 */
export function formatNumber(value: unknown): string {
  if (isEmptyValue(value)) {
    return '0'
  }
  const numberValue = Number(value)
  return Number.isNaN(numberValue) ? '' : numberValue.toLocaleString()
}

/** 格式化百分比展示（已有百分数 → x.xx%）；缺值和非法值留白 */
export function formatDisplayPercent(value: DecimalValue, digits = 2): string {
  const percent = formatPercent(value, digits)
  return percent ? `${percent}%` : ''
}

const DECIMAL_PATTERN = /^([+-]?)(\d*)(?:\.(\d*))?(?:e([+-]?\d+))?$/i

/** 匹配有限数字或未分组的十进制字符串（允许科学计数法）；空值、空白和非法值返回 null */
function matchDecimal(value: unknown): RegExpExecArray | null {
  const text = typeof value === 'number' ? String(value) : typeof value === 'string' ? value.trim() : ''
  const match = DECIMAL_PATTERN.exec(text)
  return match && (match[2] || match[3]) && Number.isFinite(Number(text)) ? match : null
}

/** 规范小数位数：0 ~ 20 的整数才生效，否则用默认值 */
function normalizeDigits(digits: unknown, defaultDigits: number): number {
  return typeof digits === 'number' && Number.isInteger(digits) && digits >= 0 && digits <= 20
    ? digits
    : defaultDigits
}

/** 十进制数字串加一 */
function incrementDigits(digits: string): string {
  const chars = digits.split('')
  for (let i = chars.length - 1; i >= 0; i--) {
    if (chars[i] !== '9') {
      chars[i] = String(Number(chars[i]) + 1)
      return chars.join('')
    }
    chars[i] = '0'
  }
  return `1${chars.join('')}`
}

/**
 * 按十进制字面量舍入并格式化：先舍入到 digits 位（半值远离零），再按需分组，消除负零；空值或非法值返回空串
 *
 * @param value 数值或十进制字符串
 * @param digits 小数位数，调用方先规范
 * @param useGrouping 是否使用千分位分组
 * @param shift 小数点左移的位数，分转元传 2
 */
function formatDecimalText(value: unknown, digits: number, useGrouping = false, shift = 0): string {
  const match = matchDecimal(value)
  if (!match) {
    return ''
  }
  const [, sign, integerText, fractionText = '', exponentText = '0'] = match
  // 去掉前导零，significant 的前 roundIndex 位是舍入后保留的部分
  const allDigits = integerText + fractionText
  const significant = allDigits.replace(/^0+/, '')
  const roundIndex = integerText.length - (allDigits.length - significant.length) + Number(exponentText) - shift + digits
  let units = '0'
  if (significant && roundIndex >= 0) {
    const padded = significant.padEnd(roundIndex + 1, '0')
    units = padded.slice(0, roundIndex) || '0'
    if (padded.charAt(roundIndex) >= '5') {
      units = incrementDigits(units)
    }
  }
  units = units.padStart(digits + 1, '0')
  let integerPart = units.slice(0, units.length - digits)
  if (useGrouping) {
    integerPart = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, ',')
  }
  const negative = sign === '-' && /[1-9]/.test(units)
  return `${negative ? '-' : ''}${integerPart}${digits ? `.${units.slice(-digits)}` : ''}`
}

/** 十进制字面量的小数位数，科学计数法按指数折算，最小为 0 */
function getDecimalScale(match: RegExpExecArray): number {
  return Math.max(0, (match[3] || '').length - Number(match[4] || 0))
}

/** 十进制字面量乘以 10 的 scale 次幂，scale 不小于其小数位数时结果是整数；scale 超过 20 时返回 NaN，避免展开过长的数字串，由调用方回退 */
function scaleToInteger(match: RegExpExecArray, scale: number): number {
  return scale > 20 ? Number.NaN : Number(formatDecimalText(match[0], 0, false, -scale))
}

/** 格式化普通小数，默认两位，精度非法时回退默认值；缺值和非法值留白 */
export function formatDecimal(value: DecimalValue, digits = 2): string {
  return formatDecimalText(value, normalizeDigits(digits, 2))
}

/** 格式化业务数量，默认三位，精度非法时回退默认值；缺值和非法值留白 */
export function formatCount(value: DecimalValue, digits = 3): string {
  return formatDecimalText(value, normalizeDigits(digits, 3))
}

/** 格式化元金额，默认两位、不分组，精度非法时回退默认值；缺值和非法值留白 */
export function formatYuan(value: DecimalValue, digits = 2, useGrouping = false): string {
  return formatDecimalText(value, normalizeDigits(digits, 2), useGrouping === true)
}

/** 分转元展示，默认两位，精度非法时回退默认值；缺值和非法值留白 */
export function formatFenToYuan(fen: DecimalValue, digits = 2): string {
  return formatDecimalText(fen, normalizeDigits(digits, 2), false, 2)
}

/** 格式化已有百分数（不带 %），默认两位，精度非法时回退默认值；缺值和非法值留白 */
export function formatPercent(value: DecimalValue, digits = 2): string {
  return formatDecimalText(value, normalizeDigits(digits, 2))
}

/** 按部分和总量格式化占比百分数（不带 %，先乘 100 再除，按十进制半值远离零舍入，82 / 320 → 25.63、0.17 / 5.44 → 3.13），默认两位；分母为 0 时按 0 展示，缺值和非法值留白 */
export function formatRatioAsPercent(part: DecimalValue, total: DecimalValue, digits = 2): string {
  const partMatch = matchDecimal(part)
  const totalMatch = matchDecimal(total)
  if (!partMatch || !totalMatch) {
    return ''
  }
  const fractionDigits = normalizeDigits(digits, 2)
  const totalNumber = Number(totalMatch[0])
  if (totalNumber === 0) {
    return formatDecimalText(0, fractionDigits)
  }
  // 两数同乘 10 的幂化为整数，按整数商和余数舍入，避免浮点误差；不依赖 BigInt，兼容小程序
  const scale = Math.max(getDecimalScale(partMatch), getDecimalScale(totalMatch))
  const partUnits = scaleToInteger(partMatch, scale)
  const totalUnits = scaleToInteger(totalMatch, scale)
  const dividend = Math.abs(partUnits) * 10 ** (fractionDigits + 2)
  const divisor = Math.abs(totalUnits)
  if (!Number.isSafeInteger(dividend + divisor)) {
    // 小数位过多或超出安全整数时，回退浮点计算
    const percent = Number(partMatch[0]) * 100 / totalNumber
    return formatDecimalText(percent, fractionDigits)
  }
  let quotient = Math.floor(dividend / divisor)
  let remainder = dividend - quotient * divisor
  if (remainder < 0) {
    quotient--
    remainder += divisor
  }
  // 半值远离零
  if (remainder * 2 >= divisor) {
    quotient++
  }
  const sign = partUnits * totalUnits < 0 ? '-' : ''
  return formatDecimalText(`${sign}${quotient}`, fractionDigits, false, fractionDigits)
}

/** 分转元（数值；空值/非数字回退 0） */
export function fenToYuan(value: any) {
  if (value === undefined || value === null || value === '') {
    return 0
  }
  const amount = Number(value)
  return Number.isNaN(amount) ? 0 : amount / 100
}

/** 元转分（整数；空值/非数字回退 0） */
export function yuanToFen(value: any) {
  if (value === undefined || value === null || value === '') {
    return 0
  }
  const amount = Number(value)
  return Number.isNaN(amount) ? 0 : Math.round(amount * 100)
}

/** 格式化金额展示（分 → ￥x.xx）；缺值和非法值留白 */
export function formatDisplayMoney(value: DecimalValue) {
  const yuan = formatFenToYuan(value)
  return yuan ? `￥${yuan}` : ''
}

/** 基点转百分数（数值，8000 → 80、1234 → 12.34；空值/非数字回退 0） */
export function basisPointsToPercent(value: any) {
  if (value === undefined || value === null || value === '') {
    return 0
  }
  const basisPoints = Number(value)
  return Number.isNaN(basisPoints) ? 0 : basisPoints / 100
}

/** 百分数转基点（整数，80 → 8000、12.34 → 1234；空值/非数字回退 0） */
export function percentToBasisPoints(value: any) {
  if (value === undefined || value === null || value === '') {
    return 0
  }
  const percent = Number(value)
  return Number.isNaN(percent) ? 0 : Math.round(percent * 100)
}

/** 百分数转比例（80 → 0.8、12.5 → 0.125） */
export function percentToRatio(percent: number): number {
  return percent / 100
}

/** 普通折扣券百分数转折数，用于表单回填（80 → 8、85 → 8.5；合法范围 10 ~ 99 的整数） */
export function percentToDiscount(percent: number): number {
  return percent / 10
}

/** 普通折扣券折数转百分数，按 Math.round 取整，用于表单提交（8 → 80、8.5 → 85；合法范围 1 ~ 9.9，最多一位小数） */
export function discountToPercent(discount: number): number {
  return Math.round(discount * 10)
}
