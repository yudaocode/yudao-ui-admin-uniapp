<script lang="ts" setup>
import type { CascaderOption } from '@wot-ui/ui/components/wd-cascader/types'
import type { NormalizedFormCreateRule } from '../../../../types/typing'
import { computed, ref, watch } from 'vue'

import { getPlaceholder } from '../core/utils'

type CascaderValue = string | number

const props = defineProps<{
  disabled?: boolean
  modelValue?: any
  rule: NormalizedFormCreateRule
  titleWidth?: string | number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: any]
  'change': [value: any]
  'cancel': []
  'close': []
  'confirm': [value: any]
  'open': []
}>()

const visible = ref(false)
const closingByConfirm = ref(false)

const placeholder = computed(() => getPlaceholder(props.rule, '请选择'))
const fieldNames = computed(() => getFieldNames())
const options = computed(() => normalizeOptions(getSourceOptions()))
const cascaderValue = computed(() => normalizeCascaderValue(props.modelValue))
const checkStrictly = computed(() => props.rule.props?.checkStrictly ?? props.rule.props?.props?.checkStrictly ?? false)
const componentProps = computed(() => getComponentProps())
const displayValue = computed(() => formatDisplayValue(props.modelValue))

watch(visible, (value) => {
  if (value) {
    emit('open')
  } else {
    emit('close')
    if (!closingByConfirm.value) {
      emit('cancel')
    }
    closingByConfirm.value = false
  }
})

/** 打开级联选择器 */
function open() {
  if (props.disabled) {
    return
  }
  visible.value = true
}

/** 确认选择，按 emitPath 回写完整路径或末级值 */
function handleConfirm({ value, selectedOptions }: { value: any, selectedOptions?: CascaderOption[] }) {
  closingByConfirm.value = true
  const values = getSelectedValues(value, selectedOptions)
  const leafValue = values.length ? values[values.length - 1] : value
  const nextValue = shouldEmitPath()
    ? values
    : (leafValue === '' || leafValue === undefined ? undefined : leafValue)

  emit('update:modelValue', nextValue)
  emit('change', nextValue)
  emit('confirm', nextValue)
}

/** 获得规则配置的原始选项 */
function getSourceOptions() {
  const ruleProps = props.rule.props || {}
  const candidates = [
    ruleProps.options,
    ruleProps.data,
    ruleProps.treeData,
    props.rule.options,
  ]
  return candidates.find(item => Array.isArray(item)) || []
}

/** 把原始选项转换为级联选项，丢弃值无效的节点 */
function normalizeOptions(list: Record<string, any>[]): CascaderOption[] {
  const fields = fieldNames.value
  return list
    .map((item) => {
      const value = getNodeValue(item, fields.value)
      if (!isValidValue(value)) {
        return undefined
      }
      const text = getNodeText(item, fields.label, value)
      const children = Array.isArray(item[fields.children])
        ? normalizeOptions(item[fields.children])
        : []
      return {
        disabled: item.disabled,
        isLeaf: item.isLeaf,
        text,
        tip: item.tip,
        value,
        ...(children.length ? { children } : {}),
      }
    })
    .filter(Boolean) as CascaderOption[]
}

/** 获得选项的字段名配置 */
function getFieldNames() {
  const ruleProps = props.rule.props || {}
  const fieldProps = ruleProps.fieldNames || ruleProps.props || {}
  return {
    children: fieldProps.children || ruleProps.childrenKey || 'children',
    label: fieldProps.label || fieldProps.text || ruleProps.labelKey || ruleProps.textKey || 'label',
    value: fieldProps.value || ruleProps.valueKey,
  }
}

/** 获得节点的值 */
function getNodeValue(item: Record<string, any>, configuredValueKey?: string): any {
  if (configuredValueKey && item[configuredValueKey] !== undefined) {
    return item[configuredValueKey]
  }
  return item.value ?? item.key ?? item.id
}

/** 获得节点的显示文本 */
function getNodeText(item: Record<string, any>, configuredLabelKey: string | undefined, value: CascaderValue) {
  if (configuredLabelKey && item[configuredLabelKey] !== undefined) {
    return String(item[configuredLabelKey])
  }
  return String(item.label ?? item.text ?? item.name ?? item.title ?? value)
}

/** 规范化绑定值，过滤无效值 */
function normalizeCascaderValue(value: any): CascaderValue | CascaderValue[] | '' {
  if (Array.isArray(value)) {
    return value.filter(isValidValue)
  }
  return isValidValue(value) ? value : ''
}

/** 格式化显示文本，按选项路径拼接 */
function formatDisplayValue(value: any) {
  const values = Array.isArray(value) ? value.filter(isValidValue) : []
  const leafValue = values.length ? values[values.length - 1] : value

  if (!isValidValue(leafValue)) {
    return ''
  }

  const path = findPathByValue(options.value, leafValue)
  if (path?.length) {
    return path.map(item => item.text).join(' / ')
  }

  return values.length ? values.join(' / ') : String(leafValue)
}

/** 按值查找选项路径 */
function findPathByValue(list: CascaderOption[], value: CascaderValue): CascaderOption[] | undefined {
  for (const item of list) {
    if (isSameValue(item.value, value)) {
      return [item]
    }
    const children = item.children as CascaderOption[] | undefined
    if (children?.length) {
      const childPath = findPathByValue(children, value)
      if (childPath) {
        return [item, ...childPath]
      }
    }
  }
  return undefined
}

/** 获得选中路径上的值 */
function getSelectedValues(value: any, selectedOptions?: CascaderOption[]) {
  if (selectedOptions?.length) {
    return selectedOptions.map(item => item.value).filter(isValidValue)
  }
  if (Array.isArray(value)) {
    return value.filter(isValidValue)
  }
  return isValidValue(value) ? [value] : []
}

/** 判断是否回写完整路径 */
function shouldEmitPath() {
  const ruleProps = props.rule.props || {}
  const emitPath = ruleProps.emitPath ?? ruleProps.props?.emitPath
  return emitPath !== false
}

/** 获得透传给级联组件的属性，移除由本组件处理的配置 */
function getComponentProps() {
  const {
    checkStrictly: _checkStrictly,
    childrenKey: _childrenKey,
    data: _data,
    emitPath: _emitPath,
    fieldNames: _fieldNames,
    labelKey: _labelKey,
    modelValue: _modelValue,
    options: _options,
    props: _props,
    textKey: _textKey,
    treeData: _treeData,
    valueKey: _valueKey,
    ...restProps
  } = props.rule.props || {}

  return restProps
}

/** 判断是否为有效的选项值 */
function isValidValue(value: any): value is CascaderValue {
  return (typeof value === 'string' || typeof value === 'number') && value !== ''
}

/** 判断两个值是否相同，字符串和数字按文本比较 */
function isSameValue(left: any, right: CascaderValue) {
  return left === right || String(left) === String(right)
}
</script>

<template>
  <view class="fc-cascader">
    <wd-form-item
      :title="rule.title"
      :title-width="titleWidth"
      :prop="rule.field"
      :value="displayValue"
      :placeholder="placeholder"
      :is-link="!disabled"
      @click="open"
    />

    <wd-cascader
      v-model:visible="visible"
      :model-value="cascaderValue"
      :options="options"
      :title="rule.title || '请选择'"
      :check-strictly="checkStrictly"
      text-key="text"
      value-key="value"
      children-key="children"
      v-bind="componentProps"
      @confirm="handleConfirm"
    />
  </view>
</template>
