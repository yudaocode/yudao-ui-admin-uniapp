<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { BpmCategoryRespVO } from '@/api/bpm/category'

import { onMounted, ref } from 'vue'

import { getSimpleCategoryList } from '@/api/bpm/category'

const props = withDefaults(defineProps<{
  modelValue?: string
  label?: string
  placeholder?: string
}>(), {
  label: '流程分类',
  placeholder: '请选择流程分类',
})

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
  'change': [item: BpmCategoryRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<BpmCategoryRespVO[]>([])

/** 更新流程分类 */
function handleUpdate(value?: string) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.code === value))
}

/** 格式化流程分类 */
function format(value?: string) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || currentValue || ''
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleCategoryList()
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
    value-key="code"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
