<script lang="ts" setup>
import type { ImChannelRespVO } from '@/api/im/manager/channel'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleChannelList } from '@/api/im/manager/channel'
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
  label: '所属频道',
  labelWidth: '180rpx',
  placeholder: '请选择频道',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: ImChannelRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<ImChannelRespVO[]>([])

/** 加载频道选项 */
async function loadOptions() {
  try {
    options.value = buildStatusOptions(await getSimpleChannelList())
  } catch {
    options.value = []
  }
}

/** 打开前确保频道选项 */
function ensureOptions() {
  if (options.value.length === 0) {
    loadOptions()
  }
}

/** 更新频道 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择频道 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空频道 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化频道编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(loadOptions)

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
    :before-open="ensureOptions"
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
