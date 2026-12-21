<script lang="ts" setup>
import type { PmsWorkItemLabelRespVO } from '@/api/pms/pm/workitem/label'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted } from 'vue'

import { getWorkItemLabelList } from '@/api/pms/pm/workitem/label'

const props = defineProps<{
  modelValue?: number[]
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const labels = ref<PmsWorkItemLabelRespVO[]>([]) // 标签选项来源

const columns = computed(() => labels.value.map(item => ({ label: item.name, value: item.id }))) // 标签选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value ?? [])
}

/** 格式化标签 */
function format(value?: number[]) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 初始化 */
onMounted(async () => {
  labels.value = await getWorkItemLabelList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    label="标签"
    :columns="columns"
    type="checkbox"
    placeholder="全部标签"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
