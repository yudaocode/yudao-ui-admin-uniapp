<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleAgentList } from '@/api/ai/agent'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  filterable?: boolean
}>(), {
  label: 'Agent',
  labelWidth: '220rpx',
  placeholder: '请选择 Agent',
  prop: '',
  disabled: false,
  clearable: false,
  filterable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: AiAgentRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<AiAgentRespVO[]>([]) // 当前用户可用的 Agent

/** 更新 Agent */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', value == null ? undefined : options.value.find(item => item.id === value))
}

/** 格式化 Agent 编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleAgentList()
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
    :filterable="filterable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
