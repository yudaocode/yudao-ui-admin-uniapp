import { HrmSalaryOptionType } from '@/utils/constants'

/** 薪资组默认月计薪天数 */
export const HRM_SALARY_GROUP_DEFAULT_STANDARD = 21.75

/** 薪资组默认调薪规则展示文案 */
export const HRM_SALARY_GROUP_DEFAULT_CHANGE_RULE_LABEL = '按转正、调薪生效日前后的工资混合计算'

/** 薪资项类型选项 */
export const HrmSalaryOptionTypeOptions = [
  { label: '减项', value: HrmSalaryOptionType.MINUS },
  { label: '加项', value: HrmSalaryOptionType.ADD },
  { label: '计算项', value: HrmSalaryOptionType.CALCULATED },
] as const
