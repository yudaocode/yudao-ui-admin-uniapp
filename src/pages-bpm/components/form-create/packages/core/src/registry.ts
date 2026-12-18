export const FORM_CREATE_TYPE_GROUPS = {
  alert: ['alert', 'elAlert', 'ElAlert'],
  areaSelect: ['AreaSelect'],
  button: ['button', 'Button', 'elButton', 'ElButton', 'el-button'],
  calendar: ['calendar', 'Calendar', 'elCalendar', 'ElCalendar', 'date', 'datetime', 'month', 'week', 'dateRange', 'daterange', 'datetimeRange', 'datetimerange', 'monthRange', 'monthrange', 'weekRange', 'weekrange'],
  cascader: ['cascader', 'Cascader', 'elCascader', 'ElCascader'],
  colorPicker: ['colorPicker', 'ColorPicker', 'elColorPicker', 'ElColorPicker', 'color-picker'],
  datePicker: ['datePicker', 'DatePicker'],
  divider: ['divider', 'Divider', 'elDivider', 'ElDivider'],
  hidden: ['hidden', 'Hidden'],
  html: ['html', 'Html', 'HTML'],
  iframe: ['iframe', 'Iframe', 'IframeComponent', 'frame', 'Frame'],
  image: ['image', 'Image', 'img', 'Img', 'elImage', 'ElImage'],
  input: ['input', 'Input', 'field', 'password', 'url', 'email', 'search', 'text'],
  inputNumber: ['inputNumber', 'InputNumber', 'number'],
  layoutGroup: ['subForm', 'fcSubForm', 'FcSubForm'],
  richText: ['Tinymce'],
  select: ['select', 'selectMultiple'],
  signature: ['signature', 'Signature', 'signaturePad', 'SignaturePad', 'sign', 'Sign'],
  slider: ['slider', 'sliderRange'],
  subForm: ['group', 'Group', 'fcGroup', 'FcGroup', 'array', 'Array', 'tableForm', 'subTable', 'fcTableForm'],
  tag: ['tag', 'Tag', 'elTag', 'ElTag'],
  textarea: ['textarea'],
  timePicker: ['timePicker', 'TimePicker', 'time'],
  title: ['title', 'Title', 'fcTitle', 'FcTitle'],
  transfer: ['transfer', 'Transfer', 'elTransfer', 'ElTransfer'],
  treeSelect: ['treeSelect', 'TreeSelect', 'treeSelectMultiple', 'tree', 'Tree'],
  upload: ['FileUpload', 'ImageUpload', 'ImagesUpload'],
} as const

type FormCreateTypeGroup = keyof typeof FORM_CREATE_TYPE_GROUPS

const TYPE_GROUP_SETS = Object.entries(FORM_CREATE_TYPE_GROUPS).reduce((sets, [key, values]) => {
  sets[key as FormCreateTypeGroup] = new Set<string>(values)
  return sets
}, {} as Record<FormCreateTypeGroup, Set<string>>)

/** 判断组件类型是否属于指定分组 */
export function isTypeInGroup(type: string | undefined, group: FormCreateTypeGroup) {
  return !!type && TYPE_GROUP_SETS[group].has(type)
}

/** 是否为提示组件 */
export function isAlertTypeName(type?: string) {
  return isTypeInGroup(type, 'alert')
}

/** 是否为地区选择组件 */
export function isAreaSelectTypeName(type?: string) {
  return isTypeInGroup(type, 'areaSelect')
}

/** 是否为按钮组件 */
export function isButtonTypeName(type?: string) {
  return isTypeInGroup(type, 'button')
}

/** 是否为日历或日期组件 */
export function isCalendarTypeName(type?: string) {
  return isTypeInGroup(type, 'calendar')
}

/** 是否为级联选择组件 */
export function isCascaderTypeName(type?: string) {
  return isTypeInGroup(type, 'cascader')
}

/** 是否为颜色选择组件 */
export function isColorPickerTypeName(type?: string) {
  return isTypeInGroup(type, 'colorPicker')
}

/** 是否为日期选择组件 */
export function isDatePickerTypeName(type?: string) {
  return isTypeInGroup(type, 'datePicker')
}

/** 是否为分割线组件 */
export function isDividerTypeName(type?: string) {
  return isTypeInGroup(type, 'divider')
}

/** 是否为隐藏字段组件 */
export function isHiddenTypeName(type?: string) {
  return isTypeInGroup(type, 'hidden')
}

/** 是否为 HTML 组件 */
export function isHtmlTypeName(type?: string) {
  return isTypeInGroup(type, 'html')
}

/** 是否为 iframe 组件 */
export function isIframeTypeName(type?: string) {
  return isTypeInGroup(type, 'iframe')
}

/** 是否为图片组件 */
export function isImageTypeName(type?: string) {
  return isTypeInGroup(type, 'image')
}

/** 是否为输入框组件 */
export function isInputTypeName(type?: string) {
  return isTypeInGroup(type, 'input')
}

/** 是否为数字输入组件 */
export function isInputNumberTypeName(type?: string) {
  return isTypeInGroup(type, 'inputNumber')
}

/** 是否为布局分组组件 */
export function isLayoutGroupTypeName(type?: string) {
  return isTypeInGroup(type, 'layoutGroup')
}

/** 是否为富文本组件 */
export function isRichTextTypeName(type?: string) {
  return isTypeInGroup(type, 'richText')
}

/** 是否为选择器组件 */
export function isSelectTypeName(type?: string) {
  return isTypeInGroup(type, 'select')
}

/** 是否为签名组件 */
export function isSignatureTypeName(type?: string) {
  return isTypeInGroup(type, 'signature')
}

/** 是否为滑块组件 */
export function isSliderTypeName(type?: string) {
  return isTypeInGroup(type, 'slider')
}

/** 是否为子表单组件 */
export function isSubFormTypeName(type?: string) {
  return isTypeInGroup(type, 'subForm')
}

/** 是否为标签组件 */
export function isTagTypeName(type?: string) {
  return isTypeInGroup(type, 'tag')
}

/** 是否为多行文本组件 */
export function isTextareaTypeName(type?: string, props?: Record<string, any>) {
  return isTypeInGroup(type, 'textarea') || props?.type === 'textarea'
}

/** 是否为时间选择组件 */
export function isTimePickerTypeName(type?: string) {
  return isTypeInGroup(type, 'timePicker')
}

/** 是否为标题组件 */
export function isTitleTypeName(type?: string) {
  return isTypeInGroup(type, 'title')
}

/** 是否为穿梭框组件 */
export function isTransferTypeName(type?: string) {
  return isTypeInGroup(type, 'transfer')
}

/** 是否为树选择组件 */
export function isTreeSelectTypeName(type?: string) {
  return isTypeInGroup(type, 'treeSelect')
}

/** 是否为上传组件 */
export function isUploadTypeName(type?: string) {
  return isTypeInGroup(type, 'upload')
}

/** 是否为范围滑块 */
export function isSliderRangeTypeName(type?: string, props?: Record<string, any>) {
  return type === 'sliderRange' || props?.range === true
}

/** 是否为多选值 */
export function isMultipleValueType(type: string, props?: Record<string, any>) {
  return type === 'treeSelectMultiple'
    || props?.multiple
    || props?.mode === 'multiple'
    || type === 'selectMultiple'
}

/** 日历的值是否为数组：多选或范围 */
export function isCalendarArrayValueType(type: string, props?: Record<string, any>) {
  const calendarType = String(props?.type || type || 'date').toLowerCase()
  return calendarType === 'dates'
    || calendarType === 'multiple'
    || calendarType.includes('range')
}

/** 日期选择的值是否为数组：多选或范围 */
export function isDatePickerArrayValueType(type?: string, props?: Record<string, any>) {
  return isDatePickerTypeName(type) && isCalendarArrayValueType(type || '', props)
}
