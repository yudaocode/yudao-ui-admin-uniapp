<script lang="ts" setup>
import type { HrmSalaryChangeTemplateRespVO } from '@/api/hrm/salary/config/change-template'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { ref } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  options: HrmSalaryChangeTemplateRespVO[] // 父级已加载的调薪模板
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '调薪模板',
  labelWidth: '180rpx',
  placeholder: '请选择调薪模板',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: HrmSalaryChangeTemplateRespVO | undefined] // 确认选择或清空
}>()

const pickerRef = ref<YdFormPickerExpose>()

/** 更新选中值 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 确认选择 */
function handleConfirm(value?: number) {
  emit('change', props.options.find(item => item.id === value))
}

/** 清空选择 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化选中值 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- HRM 调薪模板选择器 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue ?? undefined"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
