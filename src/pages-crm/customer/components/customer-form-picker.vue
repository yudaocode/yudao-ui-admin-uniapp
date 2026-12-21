<script lang="ts" setup>
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleCustomerList } from '@/api/crm/customer'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '客户名称',
  labelWidth: '200rpx',
  placeholder: '请选择客户名称',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: CrmCustomerRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<CrmCustomerRespVO[]>([])

/** 加载客户选项 */
async function loadOptions() {
  options.value = (await getSimpleCustomerList()).filter(item => item.id != null)
}

/** 更新客户编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择客户 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空客户 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化客户编号 */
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
