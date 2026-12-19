import type { FormCreateApi, FormCreateOption, NormalizedFormCreateRule } from '../../../../types/typing'
import {
  isAlertTypeName,
  isAreaSelectTypeName,
  isButtonTypeName,
  isCalendarTypeName,
  isCascaderTypeName,
  isColorPickerTypeName,
  isDatePickerArrayValueType,
  isDatePickerTypeName,
  isDividerTypeName,
  isHiddenTypeName,
  isHtmlTypeName,
  isIframeTypeName,
  isImageTypeName,
  isInputNumberTypeName,
  isInputTypeName,
  isRichTextTypeName,
  isSelectTypeName,
  isSignatureTypeName,
  isSliderRangeTypeName,
  isSliderTypeName,
  isSubFormTypeName,
  isTagTypeName,
  isTextareaTypeName,
  isTimePickerTypeName,
  isTitleTypeName,
  isTransferTypeName,
  isTreeSelectTypeName,
  isUploadTypeName,
} from '../../../core/src/registry'
import { toArray } from '../../../utils/src'
import alias from './alias'

export const INTERNAL_LAYOUT_TITLE_TYPE = '__fcLayoutTitle'
export const INTERNAL_LAYOUT_GAP_TYPE = '__fcLayoutGap'

/** 获得规则对应的 wot 组件类型，优先取别名 */
export function getWotType(rule: NormalizedFormCreateRule) {
  return alias[rule.type as keyof typeof alias] || rule.type
}

/** 判断是否为输入框 */
export function isInputType(rule: NormalizedFormCreateRule) {
  return isInputTypeName(rule.type)
}

/** 判断是否为隐藏字段 */
export function isHiddenFieldType(rule: NormalizedFormCreateRule) {
  return isHiddenTypeName(rule.type)
}

/** 判断是否为多行文本框 */
export function isTextareaType(rule: NormalizedFormCreateRule) {
  return isTextareaTypeName(rule.type, rule.props)
}

/** 判断是否为数字输入框 */
export function isInputNumberType(rule: NormalizedFormCreateRule) {
  return isInputNumberTypeName(rule.type)
}

/** 判断是否为单值日期选择器 */
export function isDatePickerType(rule: NormalizedFormCreateRule) {
  return isDatePickerTypeName(rule.type) && !isDatePickerArrayValueType(rule.type, rule.props)
}

/** 判断是否为时间选择器 */
export function isTimePickerType(rule: NormalizedFormCreateRule) {
  return isTimePickerTypeName(rule.type)
}

/** 判断是否为级联选择器 */
export function isCascaderType(rule: NormalizedFormCreateRule) {
  return isCascaderTypeName(rule.type)
}

/** 判断是否用日历渲染，值为数组的日期选择也用日历 */
export function isCalendarType(rule: NormalizedFormCreateRule) {
  return isCalendarTypeName(rule.type) || isDatePickerArrayValueType(rule.type, rule.props)
}

/** 判断是否为按钮 */
export function isButtonType(rule: NormalizedFormCreateRule) {
  return isButtonTypeName(rule.type)
}

/** 判断是否为上传组件 */
export function isUploadType(rule: NormalizedFormCreateRule) {
  return isUploadTypeName(rule.type)
}

/** 判断是否为子表单 */
export function isSubFormType(rule: NormalizedFormCreateRule) {
  return isSubFormTypeName(rule.type)
}

/** 判断是否为穿梭框 */
export function isTransferType(rule: NormalizedFormCreateRule) {
  return isTransferTypeName(rule.type)
}

/** 判断是否为提示框 */
export function isAlertType(rule: NormalizedFormCreateRule) {
  return isAlertTypeName(rule.type)
}

/** 判断是否为标题 */
export function isTitleType(rule: NormalizedFormCreateRule) {
  return isTitleTypeName(rule.type)
}

/** 判断是否为 HTML 内容 */
export function isHtmlType(rule: NormalizedFormCreateRule) {
  return isHtmlTypeName(rule.type)
}

/** 判断是否为分割线 */
export function isDividerType(rule: NormalizedFormCreateRule) {
  return isDividerTypeName(rule.type)
}

/** 判断是否为标签 */
export function isTagType(rule: NormalizedFormCreateRule) {
  return isTagTypeName(rule.type)
}

/** 判断是否为图片 */
export function isImageType(rule: NormalizedFormCreateRule) {
  return isImageTypeName(rule.type)
}

/** 判断是否为内嵌网页 */
export function isIframeType(rule: NormalizedFormCreateRule) {
  return isIframeTypeName(rule.type)
}

/** 判断是否为富文本 */
export function isRichTextType(rule: NormalizedFormCreateRule) {
  return isRichTextTypeName(rule.type)
}

/** 判断是否为手写签名 */
export function isSignatureType(rule: NormalizedFormCreateRule) {
  return isSignatureTypeName(rule.type)
}

/** 判断是否为布局容器生成的内部标题 */
export function isLayoutTitleType(rule: NormalizedFormCreateRule) {
  return rule.type === INTERNAL_LAYOUT_TITLE_TYPE
}

/** 判断是否为布局容器生成的内部间距 */
export function isLayoutGapType(rule: NormalizedFormCreateRule) {
  return rule.type === INTERNAL_LAYOUT_GAP_TYPE
}

/** 判断是否为下拉选择 */
export function isSelectType(rule: NormalizedFormCreateRule) {
  return isSelectTypeName(rule.type)
}

/** 判断是否为滑块 */
export function isSliderType(rule: NormalizedFormCreateRule) {
  return isSliderTypeName(rule.type)
}

/** 判断是否为范围滑块 */
export function isSliderRangeType(rule: NormalizedFormCreateRule) {
  return isSliderRangeTypeName(rule.type, rule.props)
}

/** 判断是否为颜色选择器 */
export function isColorPickerType(rule: NormalizedFormCreateRule) {
  return isColorPickerTypeName(rule.type)
}

/** 判断是否为树形选择 */
export function isTreeSelectType(rule: NormalizedFormCreateRule) {
  return isTreeSelectTypeName(rule.type)
}

/** 判断是否为接口选择 */
export function isApiSelectType(rule: NormalizedFormCreateRule) {
  return rule.type === 'ApiSelect'
}

/** 判断是否为地区选择 */
export function isAreaSelectType(rule: NormalizedFormCreateRule) {
  return isAreaSelectTypeName(rule.type)
}

/** 判断是否为字典选择 */
export function isDictSelectType(rule: NormalizedFormCreateRule) {
  return rule.type === 'DictSelect'
}

/** 判断是否为用户选择 */
export function isUserSelectType(rule: NormalizedFormCreateRule) {
  return rule.type === 'UserSelect'
}

/** 判断是否为部门选择 */
export function isDeptSelectType(rule: NormalizedFormCreateRule) {
  return rule.type === 'DeptSelect'
}

/** 获得输入框的原生类型，默认 text */
export function getInputType(rule: NormalizedFormCreateRule) {
  const typeMap: Record<string, string> = {
    email: 'email',
    password: 'password',
    search: 'search',
    text: 'text',
    url: 'url',
  }
  return rule.props?.type || typeMap[rule.type] || 'text'
}

/** 获得占位文本，未配置时用前缀拼接标题 */
export function getPlaceholder(rule: NormalizedFormCreateRule, prefix: '请输入' | '请选择' = '请输入') {
  return rule.props?.placeholder || `${prefix}${rule.title || ''}`
}

/** 获得表单项的标题宽度 */
export function getTitleWidth(option: FormCreateOption) {
  return option.form?.titleWidth || option.form?.labelWidth || '200rpx'
}

/** 获得透传给组件的属性，移除事件、值和由渲染器处理的属性 */
export function getRuleProps(rule: NormalizedFormCreateRule) {
  const props = { ...(rule.props || {}) }
  Object.keys(props).forEach((key) => {
    if (/^on[A-Z]/.test(key) || key.startsWith('onUpdate:')) {
      delete props[key]
    }
  })
  delete props.disabled
  delete props.modelValue
  delete props.on
  delete props.onChange
  delete props.onClick
  delete props.options
  return props
}

/** 把事件名转换为 onXxx 处理函数名 */
export function toRuleEventHandlerName(eventName: string) {
  return `on${eventName
    .split(/[-_:]/)
    .filter(Boolean)
    .map(item => item.charAt(0).toUpperCase() + item.slice(1))
    .join('')}`
}

/** 获得规则上配置的事件处理函数 */
export function getRuleEventHandler(rule: NormalizedFormCreateRule, eventName: string) {
  const normalizedEventName = normalizeRuleEventName(eventName)
  const handlerName = toRuleEventHandlerName(normalizedEventName)
  return rule.on?.[normalizedEventName]
    || rule.on?.[eventName]
    || rule.props?.on?.[normalizedEventName]
    || rule.props?.on?.[eventName]
    || rule.props?.[handlerName]
    || rule.props?.[toRuleEventHandlerName(eventName)]
}

export interface NormalizedRuleEmitEvent {
  args: any[]
  inject: boolean
  name: string
}

/** 获得规则 emit 配置中要向外抛出的事件 */
export function getRuleEmitEvents(
  rule: NormalizedFormCreateRule,
  eventName: string,
  args: any[] = [],
  api?: FormCreateApi,
): NormalizedRuleEmitEvent[] {
  const normalizedEventName = normalizeRuleEventName(eventName)
  return toArray(rule.emit)
    .map(item => normalizeRuleEmitEvent(rule, normalizedEventName, item, args, api))
    .filter(Boolean) as NormalizedRuleEmitEvent[]
}

/** 统一事件名，值更新类事件归为 change */
export function normalizeRuleEventName(eventName: string) {
  if (eventName === 'update:modelValue' || eventName === 'updateModelValue' || eventName === 'input') {
    return 'change'
  }
  return eventName
}

/** 解析单个 emit 配置，生成带前缀的事件名和参数 */
function normalizeRuleEmitEvent(
  rule: NormalizedFormCreateRule,
  eventName: string,
  emitConfig: any,
  args: any[],
  api?: FormCreateApi,
): NormalizedRuleEmitEvent | undefined {
  if (!emitConfig) {
    return undefined
  }
  const name = typeof emitConfig === 'string' ? emitConfig : emitConfig.name
  if (normalizeRuleEventName(name) !== eventName) {
    return undefined
  }
  const prefix = typeof emitConfig === 'object'
    ? emitConfig.prefix || emitConfig.emitPrefix || rule.emitPrefix || rule.field || rule.name
    : rule.emitPrefix || rule.field || rule.name
  if (!prefix) {
    return undefined
  }
  const inject = typeof emitConfig === 'object' ? emitConfig.inject !== false : true
  return {
    args: inject ? [...args, rule, api] : args,
    inject,
    name: toKebabCase(`${prefix}-${eventName}`),
  }
}

/** 转换为短横线命名 */
function toKebabCase(value: string) {
  return value
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2')
    .replace(/[\s_:.]+/g, '-')
    .toLowerCase()
}
