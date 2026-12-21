<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai/workflow'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleWorkflowList } from '@/api/ai/workflow'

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

const pickerRef = ref<YdFormPickerExpose>()
const list = ref<AiWorkflowRespVO[]>([]) // 可以正式运行的工作流：启用、已发布，且本人的或已公开的
const columns = computed(() => {
  const result = list.value.map(item => ({ label: `${item.name} v${item.version}`, value: item.id }))
  if (props.modelValue != null && !result.some(item => item.value === props.modelValue)) {
    result.unshift({ label: `工作流 #${props.modelValue}（不可用）`, value: props.modelValue })
  }
  return result
}) // 选项；已选的工作流不在列表时保留编号

/** 格式化工作流编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleWorkflowList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- AI 工作流选择器 -->
  <yd-form-picker
    ref="pickerRef"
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
