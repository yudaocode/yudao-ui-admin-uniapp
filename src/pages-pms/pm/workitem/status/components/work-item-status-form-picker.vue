<script lang="ts" setup>
import type { PmsWorkItemStatusRespVO } from '@/api/pms/pm/workitem/status'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { ref, watch } from 'vue'

import { getWorkItemStatusList } from '@/api/pms/pm/workitem/status'

const props = withDefaults(defineProps<{
  modelValue?: number
  projectId?: number // 所属项目编号，为空时无选项
  workItemType?: number // 工作项类型，为空时无选项
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  label: '状态',
  labelWidth: '200rpx',
  placeholder: '请选择状态',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<PmsWorkItemStatusRespVO[]>([]) // 项目下该类型工作项的状态

/** 格式化状态编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 监听项目、工作项类型变化，重新加载状态 */
watch(() => [props.projectId, props.workItemType] as const, async ([projectId, workItemType]) => {
  options.value = []
  if (projectId == null || workItemType == null) {
    return
  }
  const list = await getWorkItemStatusList(projectId, workItemType)
  // 等待期间切换了工作项：丢弃响应
  if (projectId === props.projectId && workItemType === props.workItemType) {
    options.value = list
  }
}, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 工作项状态表单选择器 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="value => emit('update:modelValue', value)"
  />
</template>
