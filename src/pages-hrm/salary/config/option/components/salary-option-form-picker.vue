<script lang="ts" setup>
import type { HrmSalaryOptionRespVO } from '@/api/hrm/salary/config/option'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: number[] // 薪资项编码数组
  options: HrmSalaryOptionRespVO[] // 父级已加载的薪资项
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  label: '薪资项',
  labelWidth: '180rpx',
  placeholder: '请选择薪资项',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
  'change': [value: number[]] // 确认选择或清空
}>()

const pickerRef = ref<YdFormPickerExpose>()
const columns = computed(() => props.options.map(item => ({
  label: `${item.name} / ${item.code}`,
  value: item.code,
})))

/** 更新薪资项编码 */
function handleUpdate(value?: number[]) {
  emit('update:modelValue', value ?? [])
}

/** 选择或清空后通知父组件 */
function handleChange(value?: number[]) {
  emit('change', value ?? [])
}

/** 格式化薪资项编码 */
function format(value?: number[]) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- HRM 薪资项表单选择器：多选，选中值为薪资项编码 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :columns="columns"
    type="checkbox"
    filterable
    clearable
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleChange"
    @clear="handleChange()"
  />
</template>
