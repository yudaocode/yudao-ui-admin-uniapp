<script lang="ts" setup>
import type { PmsKnowledgeLibraryRespVO } from '@/api/pms/kb/library'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getKnowledgeLibraryPage } from '@/api/pms/kb/library'
import { getAllPageItems } from '@/utils/page'

const props = withDefaults(defineProps<{
  modelValue?: number
  allOption?: boolean // 是否提供「全部知识库」选项；回收站等后端必选库的场景关闭
}>(), {
  allOption: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: PmsKnowledgeLibraryRespVO | undefined] // 选中项变化，供父级拼接搜索文案
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const libraries = ref<PmsKnowledgeLibraryRespVO[]>([]) // 知识库选项来源

const columns = computed(() => libraries.value.map(item => ({ label: item.name, value: item.id }))) // 知识库选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  emit('change', libraries.value.find(item => item.id === value))
}

/** 格式化知识库 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 初始化 */
onMounted(async () => {
  libraries.value = await getAllPageItems((pageNo, pageSize) => getKnowledgeLibraryPage({ pageNo, pageSize }))
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    label="知识库"
    :columns="columns"
    :all-option="allOption"
    all-label="全部知识库"
    placeholder="请选择知识库"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
