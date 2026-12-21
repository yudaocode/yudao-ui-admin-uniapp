<script lang="ts" setup>
import type { CrmCustomerRespVO } from '@/api/crm/customer'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleCustomerList } from '@/api/crm/customer'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '客户名称',
  placeholder: '请选择客户名称',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: CrmCustomerRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<CrmCustomerRespVO[]>([])

/** 加载客户选项 */
async function loadOptions() {
  options.value = (await getSimpleCustomerList()).filter(item => item.id != null)
}

/** 更新客户编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化客户 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
