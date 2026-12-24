<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleAgentList } from '@/api/ai/agent'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  options?: AiAgentRespVO[] // 父级已加载的 Agent，传入时（含空数组）不再查询
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  filterable?: boolean
  type?: 'radio' | 'checkbox'
}>(), {
  label: 'Agent',
  labelWidth: '220rpx',
  placeholder: '请选择 Agent',
  prop: '',
  disabled: false,
  clearable: false,
  filterable: false,
  type: 'radio',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [item: AiAgentRespVO | undefined] // 仅单选时触发
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loadedOptions = ref<AiAgentRespVO[]>([]) // 自行加载的 Agent：当前用户可用的
const pickerOptions = computed(() => props.options ?? loadedOptions.value)

/** 更新 Agent */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
  if (Array.isArray(value)) {
    return
  }
  emit('change', value == null ? undefined : pickerOptions.value.find(item => item.id === value))
}

/** 格式化 Agent 编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedOptions.value = await getSimpleAgentList()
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
    :type="type"
    :columns="pickerOptions"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
