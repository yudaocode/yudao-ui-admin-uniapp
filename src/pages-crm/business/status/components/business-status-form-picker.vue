<script lang="ts" setup>
import type { CrmBusinessStatusStatusRespVO } from '@/api/crm/business/status'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { ref, watch } from 'vue'

import { getSimpleBusinessStatusList } from '@/api/crm/business/status'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  statusTypeId?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '商机阶段',
  labelWidth: '200rpx',
  placeholder: '请选择商机阶段',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: CrmBusinessStatusStatusRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<CrmBusinessStatusStatusRespVO[]>([])
let requestId = 0 // 请求序号：切换状态组后只采用最后一次请求的结果

/** 加载商机阶段选项 */
async function loadOptions(statusTypeId?: number | null) {
  const currentRequestId = ++requestId
  options.value = []
  if (!statusTypeId) {
    return
  }
  const list = await getSimpleBusinessStatusList(statusTypeId)
  if (currentRequestId === requestId) {
    options.value = list.filter(item => item.id != null)
  }
}

/** 更新商机阶段编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择商机阶段 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空商机阶段 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化商机阶段编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

watch(
  () => props.statusTypeId,
  value => loadOptions(value),
  { immediate: true },
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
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
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
