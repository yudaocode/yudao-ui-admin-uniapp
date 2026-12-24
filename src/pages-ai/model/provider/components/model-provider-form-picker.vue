<script lang="ts" setup>
import type { AiModelProviderRespVO } from '@/api/ai/model/provider'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleModelProviderList } from '@/api/ai/model/provider'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '模型供应商',
  labelWidth: '220rpx',
  placeholder: '请选择模型供应商',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: AiModelProviderRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<AiModelProviderRespVO[]>([]) // 模型供应商选项，包含禁用的供应商

/** 更新供应商 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择供应商 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空供应商 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化模型供应商编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  options.value = buildStatusOptions(await getSimpleModelProviderList())
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
