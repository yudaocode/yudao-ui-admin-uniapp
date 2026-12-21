<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { ref, watch } from 'vue'

import { getSimpleProductList } from '@/api/iot/product/product'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
  deviceType?: number
}>(), {
  label: '产品',
  placeholder: '请选择产品',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: IotProductRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<IotProductRespVO[]>([])

/** 加载产品选项 */
async function loadOptions() {
  options.value = await getSimpleProductList(props.deviceType)
}

/** 更新产品编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化产品编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

watch(() => props.deviceType, loadOptions, { immediate: true })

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
