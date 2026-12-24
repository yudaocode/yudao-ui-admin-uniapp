<script lang="ts" setup>
import type { ErpWarehouseRespVO } from '@/api/erp/stock/warehouse'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleWarehouseList } from '@/api/erp/stock/warehouse'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '仓库',
  placeholder: '请选择仓库',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: ErpWarehouseRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<ErpWarehouseRespVO[]>([])

/** 更新仓库编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化仓库编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleWarehouseList(CommonStatusEnum.ENABLE)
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
