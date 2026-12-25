<script lang="ts" setup>
import type { PmsIterationRespVO } from '@/api/pms/pm/iteration'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getIterationPage } from '@/api/pms/pm/iteration'
import { getAllPageItems } from '@/utils/page'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  options?: PmsIterationRespVO[] // 父级已加载的迭代，传入后（含空数组）不再自查
  projectId?: number // 所属项目编号，为空时提示先选项目
  type?: 'radio' | 'checkbox'
  label?: string
  placeholder?: string
}>(), {
  type: 'radio',
  label: '迭代',
  placeholder: '请选择迭代',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [item: PmsIterationRespVO | undefined] // 选中项变化（单选），供父级拼接搜索文案
}>()

const toast = useToast()
const pickerRef = ref<YdSearchPickerExpose>()
const loadedIterations = ref<PmsIterationRespVO[]>([]) // 未传 options 时查询的迭代
const iterations = computed(() => props.options ?? loadedIterations.value) // 迭代选项来源

const columns = computed(() => iterations.value.map(item => ({ label: item.name, value: item.id }))) // 迭代选项

/** 打开前校验：迭代从属于项目 */
function beforeOpen() {
  if (!props.projectId) {
    toast.warning('请先选择项目')
    return false
  }
}

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  emit('change', iterations.value.find(item => item.id === value))
}

/** 格式化迭代 */
function format(value?: number | number[]) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

watch(() => props.projectId, async (projectId) => {
  if (props.options) {
    return
  }
  loadedIterations.value = projectId
    ? await getAllPageItems((pageNo, pageSize) => getIterationPage({ pageNo, pageSize, projectId }))
    : []
}, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    :all-option="type === 'radio'"
    all-label="全部迭代"
    :placeholder="placeholder"
    :type="type"
    filterable
    :before-open="beforeOpen"
    @update:model-value="handleUpdate"
  />
</template>
