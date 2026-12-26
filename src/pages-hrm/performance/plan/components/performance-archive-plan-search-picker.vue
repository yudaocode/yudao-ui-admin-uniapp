<script lang="ts" setup>
import type { HrmPerformancePlanRespVO } from '@/api/hrm/performance/plan'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getPerformanceArchivePlanSimpleList } from '@/api/hrm/performance/assessment'

const props = withDefaults(defineProps<{
  modelValue?: number
  options?: HrmPerformancePlanRespVO[] // 父级已加载的归档考核计划，传入后（含空数组）不再自查
  label?: string
}>(), {
  options: undefined,
  label: '考核计划',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const loadedList = ref<HrmPerformancePlanRespVO[]>([]) // 未传 options 时自查的归档考核计划
const columns = computed(() => (props.options ?? loadedList.value).filter(item => item.id != null))

/** 更新归档考核计划 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化归档考核计划编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedList.value = await getPerformanceArchivePlanSimpleList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- HRM 归档考核计划搜索选择器 -->
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    label-key="name"
    value-key="id"
    placeholder="请选择考核计划"
    filterable
    all-option
    @update:model-value="handleUpdate"
  />
</template>
