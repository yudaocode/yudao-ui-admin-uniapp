<script lang="ts" setup>
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleMcpList } from '@/api/ai/mcp'

const props = withDefaults(defineProps<{
  modelValue?: number | number[] | null
  options?: Pick<AiMcpRespVO, 'id' | 'name'>[] // 父级已加载的 MCP 服务，传入后（含空数组）不再自查
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  type?: 'radio' | 'checkbox' // 选择类型；checkbox 绑定编号数组
}>(), {
  options: undefined,
  label: 'MCP',
  labelWidth: '200rpx',
  placeholder: '请选择 MCP',
  prop: '',
  disabled: false,
  clearable: false,
  type: 'radio',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loadedList = ref<AiMcpRespVO[]>([]) // 未传 options 时自查的 MCP 服务
const columns = computed(() => props.options ?? loadedList.value)

/** 更新选中值 */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
}

/** 格式化选中值 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedList.value = await getSimpleMcpList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- MCP 服务选择器 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue ?? undefined"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :type="type"
    :columns="columns"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
