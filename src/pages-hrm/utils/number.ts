import type { HrmInsuranceSchemeProjectSaveReqVO } from '@/api/hrm/insurance/scheme'
import { formatDecimalValue } from '@/utils/number'

/** 按比例计算参保项目金额 */
export function calculateHrmInsuranceProjectAmount(
  project: Pick<HrmInsuranceSchemeProjectSaveReqVO, 'baseAmount' | 'corporateRate' | 'personalRate'>,
  side: 'corporate' | 'personal',
) {
  const rate = side === 'corporate' ? project.corporateRate : project.personalRate
  return Number(project.baseAmount || 0) * Number(rate || 0) * 0.01
}

/** 格式化 HRM 天数（最多两位小数、去尾零；缺值按 0） */
export function formatHrmDays(value?: number | null): string {
  return formatDecimalValue(value ?? 0, 2, { trimTrailingZeros: true })
}
