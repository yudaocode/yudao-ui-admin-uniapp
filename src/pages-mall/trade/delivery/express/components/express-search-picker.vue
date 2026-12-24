<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'

import { onMounted, ref } from 'vue'

import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '快递公司',
  placeholder: '请选择快递公司',
})

const emit = defineEmits<{
  'update:modelValue': [value?: number]
  'change': [item: DeliveryExpressSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<DeliveryExpressSimpleRespVO[]>([])

/** 更新快递公司 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化快递公司 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleDeliveryExpressList(CommonStatusEnum.ENABLE)
})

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
    all-option
    @update:model-value="handleUpdate"
  />
</template>
