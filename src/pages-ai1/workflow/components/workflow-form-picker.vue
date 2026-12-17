<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'

import { computed, onMounted, ref } from 'vue'

import { getSimpleWorkflowList } from '@/api/ai1/workflow'

const props = withDefaults(defineProps<{
  modelValue?: number // 工作流编号
  label?: string // 字段标题
  labelWidth?: string // 标题宽度
  prop?: string // wd-form 校验字段名
  placeholder?: string // 未选择时占位
  disabled?: boolean
}>(), {
  label: '工作流',
  placeholder: '请选择工作流',
})
const emit = defineEmits<{
  'update:modelValue': [value?: number]
}>()

const list = ref<AiWorkflowRespVO[]>([]) // 可以正式运行的工作流：启用、已发布，且本人的或已公开的
const columns = computed(() => {
  const result = list.value.map(item => ({ label: `${item.name} v${item.version}`, value: item.id }))
  if (props.modelValue != null && !result.some(item => item.value === props.modelValue)) {
    result.unshift({ label: `工作流 #${props.modelValue}（不可用）`, value: props.modelValue })
  }
  return result
}) // 选项；已选的工作流不在列表时保留编号

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleWorkflowList()
})
</script>

<template>
  <!-- AI 工作流选择器 -->
  <yd-form-picker
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :columns="columns"
    :placeholder="placeholder"
    :disabled="disabled"
    filterable
    @update:model-value="value => emit('update:modelValue', value as number | undefined)"
  />
</template>
