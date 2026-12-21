<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge/knowledge'

import { onMounted, ref } from 'vue'

import { getSimpleKnowledgeList } from '@/api/ai/knowledge/knowledge'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '知识库',
  placeholder: '请选择知识库',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: AiKnowledgeRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<AiKnowledgeRespVO[]>([])

/** 更新知识库 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化知识库 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleKnowledgeList()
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
