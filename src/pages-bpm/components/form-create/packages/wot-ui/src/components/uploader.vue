<script lang="ts" setup>
import type { NormalizedFormCreateRule } from '../../../../types/typing'
import { computed } from 'vue'

const props = defineProps<{
  disabled?: boolean
  modelValue?: any
  rule: NormalizedFormCreateRule
  titleWidth?: string | number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: any]
  'change': [value: any]
  'success': [value: any]
  'fail': [value: any]
  'remove': [value: any]
}>()

const DEFAULT_MAX_NUMBER = 5 // 多文件、多图的数量默认值，与设计器一致

// ===== rule → 组件 props 的映射：组件类型 FileUpload / ImageUpload / ImagesUpload，属性 accept / maxSize / maxNumber =====

const isImage = computed(() => props.rule.type === 'ImageUpload' || props.rule.type === 'ImagesUpload')
const configuredLimit = computed(() => {
  const maxNumber = props.rule.props?.maxNumber
  return maxNumber === undefined || maxNumber === null || maxNumber === '' ? DEFAULT_MAX_NUMBER : toPositiveNumber(maxNumber)
}) // 设计器不把缺省属性写入表单 JSON，未配置的数量按设计器默认值
// 单图上传、数量限制为 1 时值为字符串，其它为数组
const single = computed(() => props.rule.type === 'ImageUpload' || configuredLimit.value === 1)
const directory = computed(() => props.rule.props?.directory || '')
const disabled = computed(() => props.disabled || !!props.rule.props?.disabled)
const maxSize = computed(() => toPositiveNumber(props.rule.props?.maxSize))
const acceptList = computed<string[]>(() => {
  const accept = props.rule.props?.accept
  return Array.isArray(accept) ? accept.map(item => String(item || '').trim()).filter(Boolean) : []
})
const showDescription = computed(() => props.rule.props?.showDescription !== false) // 未配置时显示大小、格式提示，与设计器默认值一致

// ===== 表单值 ↔ 组件值的归一化 =====

const arrayValue = computed(() => toUrlArray(props.modelValue))
const singleValue = computed(() => arrayValue.value[0] || '')

/** 把值转换为地址数组 */
function toUrlArray(value: any): string[] {
  if (Array.isArray(value)) {
    return value.filter(Boolean)
  }
  if (typeof value === 'string') {
    return value ? value.split(',').filter(Boolean) : []
  }
  return value ? [value] : []
}

/** 上传组件值变化时提交 */
function onUpdate(value: string | string[]) {
  emitValue(Array.isArray(value) ? value : (value ? [value] : []))
}

/** 提交上传值，单个时提交字符串 */
function emitValue(urls: string[]) {
  const value = single.value ? (urls[0] || '') : urls
  emit('update:modelValue', value)
  emit('change', value)
}

/** 转换为正数，非法值返回 undefined */
function toPositiveNumber(value: any) {
  const num = Number(value)
  return Number.isFinite(num) && num > 0 ? num : undefined
}
</script>

<template>
  <wd-form-item :title="rule.title" :title-width="titleWidth" :prop="rule.field" layout="vertical">
    <!-- 统一复用封装的 yd-upload 三件套，与静态表单保持同一套组件 -->
    <yd-upload-img
      v-if="isImage && single"
      :model-value="singleValue"
      :directory="directory"
      :disabled="disabled"
      :max-size="maxSize"
      :accept="acceptList"
      @update:model-value="onUpdate"
      @success="emit('success', $event)"
      @fail="emit('fail', $event)"
      @remove="emit('remove', $event)"
    />
    <yd-upload-imgs
      v-else-if="isImage"
      :model-value="arrayValue"
      :directory="directory"
      :disabled="disabled"
      :max-number="configuredLimit"
      :max-size="maxSize"
      :accept="acceptList"
      @update:model-value="onUpdate"
      @success="emit('success', $event)"
      @fail="emit('fail', $event)"
      @remove="emit('remove', $event)"
    />
    <yd-upload-file
      v-else
      :model-value="single ? singleValue : arrayValue"
      :directory="directory"
      :disabled="disabled"
      :max-number="single ? 1 : configuredLimit"
      :max-size="maxSize"
      :accept="acceptList"
      :show-description="showDescription"
      @update:model-value="onUpdate"
      @success="emit('success', $event)"
      @fail="emit('fail', $event)"
      @remove="emit('remove', $event)"
    />
  </wd-form-item>
</template>
