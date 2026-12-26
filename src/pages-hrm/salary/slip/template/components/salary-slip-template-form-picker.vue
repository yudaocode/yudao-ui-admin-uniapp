<script lang="ts" setup>
import type { HrmSalarySlipTemplateRespVO } from '@/api/hrm/salary/slip/template'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { ref } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  options: HrmSalarySlipTemplateRespVO[] // 父级已加载的工资条模板
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '工资条模板',
  labelWidth: '200rpx',
  placeholder: '请选择模板',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()

/** 更新选中值 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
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
  <!-- HRM 工资条模板选择器 -->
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
  />
</template>
