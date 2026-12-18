import { AJ_EXCEL_PARAM_TYPE } from '@/utils/constants'

/** Excel 查询参数的控件设置：同源 viewConfig.ts 的 AjExcelParamConfig；没有设置的参数按文本框显示，标签为参数名 */
export interface AjExcelParamConfig {
  label?: string // 中文显示名
  type?: string // 控件类型，见 AJ_EXCEL_PARAM_TYPE
  multiple?: boolean // 下拉多选：值用英文逗号拼接后提交
  dictType?: string // 字典下拉：预览时后端按字典填入 options
  options?: { label: string, value: string }[] // 下拉选项
  defaultValue?: string
}

/** 查询参数：{ 数据集编码: { 参数名: 值 } }；分组为 null 时当作没有参数 */
export type AjSetParam = Record<string, Record<string, any> | null>

/** 查询表单的一组参数：一个数据集 */
export interface AjParamGroup {
  name: string // 数据集编码
  children: { name: string, label: string, value: any, config?: AjExcelParamConfig }[]
}

/** 解析查询参数 JSON；不是对象或解析失败时返回空对象 */
export function parseSetParam(text?: string): AjSetParam {
  try {
    const value = text ? JSON.parse(text) : null
    return value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  } catch {
    return {}
  }
}

/** 读取 Excel 快照 custom.ajViewConfig.params 里的控件设置；内容为空或格式不对时没有设置，按文本框显示 */
export function parseExcelParamConfigs(content?: string): Record<string, Record<string, AjExcelParamConfig>> | undefined {
  try {
    const params = content ? JSON.parse(content)?.custom?.ajViewConfig?.params : undefined
    return params && typeof params === 'object' && !Array.isArray(params) ? params : undefined
  } catch {
    return undefined
  }
}

/** 参数值转成表单值：同源 toFormValue，下拉转成字符串与选项一致，多选拆成数组 */
function toFormValue(value: any, config?: AjExcelParamConfig) {
  if (config?.type !== AJ_EXCEL_PARAM_TYPE.SELECT || !config.options || value == null) {
    return value
  }
  if (!config.multiple) {
    return String(value)
  }
  return String(value) === '' ? [] : String(value).split(',')
}

/** 按查询参数与控件设置生成查询表单 */
export function buildParamGroups(setParam: AjSetParam, configs?: Record<string, Record<string, AjExcelParamConfig>>): AjParamGroup[] {
  return Object.entries(setParam).map(([name, params]) => ({
    name,
    children: Object.entries(params ?? {}).map(([paramName, value]) => {
      const config = configs?.[name]?.[paramName]
      return { name: paramName, label: config?.label || paramName, value: toFormValue(value, config), config }
    }),
  }))
}

/** 表单值转成提交值：同源 toParamValue，多选用英文逗号拼接；undefined（清空的下拉）提交空串保留参数键；null 原样提交 */
function toParamValue(value: any) {
  if (Array.isArray(value)) {
    return value.join(',')
  }
  return value === undefined ? '' : value
}

/** 查询表单转成提交的查询参数 JSON */
export function buildSetParamText(groups: AjParamGroup[]) {
  return JSON.stringify(Object.fromEntries(groups.filter(group => group.name).map(group => [
    group.name,
    Object.fromEntries(group.children.map(param => [param.name, toParamValue(param.value)])),
  ])))
}
