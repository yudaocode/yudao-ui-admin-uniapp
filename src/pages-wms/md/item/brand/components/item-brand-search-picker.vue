<script lang="ts" setup>
import type { WmsItemBrandRespVO } from '@/api/wms/md/item/brand'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleItemBrandList } from '@/api/wms/md/item/brand'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '商品品牌',
  placeholder: '请选择商品品牌',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: WmsItemBrandRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<WmsItemBrandRespVO[]>([])

/** 更新商品品牌编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(option => option.id === value))
}

/** 格式化商品品牌编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleItemBrandList()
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
