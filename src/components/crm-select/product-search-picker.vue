<script lang="ts" setup>
import type { CrmProductRespVO } from '@/api/crm/product'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleProductList } from '@/api/crm/product'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '产品',
  placeholder: '请选择产品',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: CrmProductRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<CrmProductRespVO[]>([])

/** 更新产品 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化产品编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleProductList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- CRM 产品搜索选择器 -->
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
