<script lang="ts" setup>
import type { WmsMerchantRespVO } from '@/api/wms/md/merchant'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleMerchantList } from '@/api/wms/md/merchant'
import { WmsCustomerMerchantTypeList, WmsSupplierMerchantTypeList } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
  customer?: boolean
  supplier?: boolean
}>(), {
  label: '往来企业',
  placeholder: '请选择往来企业',
  customer: false,
  supplier: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: WmsMerchantRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<WmsMerchantRespVO[]>([])

/** 更新往来企业编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(option => option.id === value))
}

/** 格式化往来企业编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  const types = props.supplier
    ? WmsSupplierMerchantTypeList
    : props.customer
      ? WmsCustomerMerchantTypeList
      : undefined
  options.value = await getSimpleMerchantList(types ? { types } : undefined)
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
    @update:model-value="handleUpdate"
  />
</template>
