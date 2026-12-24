<script lang="ts" setup>
import type { ErpSupplierRespVO } from '@/api/erp/purchase/supplier'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleSupplierList } from '@/api/erp/purchase/supplier'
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
  label: '供应商',
  labelWidth: '220rpx',
  placeholder: '请选择供应商',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: ErpSupplierRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<ErpSupplierRespVO[]>([])

/** 加载供应商选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = buildStatusOptions(await getSimpleSupplierList())
}

/** 更新供应商编号 */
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

/** 格式化供应商编号 */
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
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
