<script lang="ts" setup>
import type { PmsProjectRespVO } from '@/api/pms/pm/project'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getProjectPage } from '@/api/pms/pm/project'
import { getAllPageItems } from '@/utils/page'

const props = defineProps<{
  modelValue?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: PmsProjectRespVO | undefined] // 选中项变化，供父级拼接搜索文案
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const projects = ref<PmsProjectRespVO[]>([]) // 项目选项来源
const columns = computed(() => projects.value.map(item => ({ label: item.name, value: item.id }))) // 项目选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  emit('change', projects.value.find(item => item.id === value))
}

/** 格式化项目 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 初始化 */
onMounted(async () => {
  projects.value = await getAllPageItems((pageNo, pageSize) => getProjectPage({ pageNo, pageSize }))
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    label="项目"
    :columns="columns"
    all-option
    all-label="全部项目"
    placeholder="请选择项目"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
