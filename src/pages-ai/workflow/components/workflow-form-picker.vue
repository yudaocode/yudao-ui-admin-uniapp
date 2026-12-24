<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai/workflow'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleWorkflowList } from '@/api/ai/workflow'

const props = withDefaults(defineProps<{
  modelValue?: number | number[] // 工作流编号，多选时为编号数组
  options?: AiWorkflowRespVO[] // 父级已加载的工作流，传入时（含空数组）不再查询
  label?: string // 字段标题
  labelWidth?: string // 标题宽度
  prop?: string // wd-form 校验字段名
  placeholder?: string // 未选择时占位
  disabled?: boolean
  type?: 'radio' | 'checkbox'
  showVersion?: boolean // 选项是否展示版本号
}>(), {
  label: '工作流',
  placeholder: '请选择工作流',
  type: 'radio',
  showVersion: true,
})
const emit = defineEmits<{
  'update:modelValue': [value?: number | number[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const list = ref<AiWorkflowRespVO[]>([]) // 可以正式运行的工作流：启用、已发布，且本人的或已公开的
const columns = computed(() => {
  const result = (props.options ?? list.value).map(item => ({
    label: props.showVersion ? `${item.name} v${item.version}` : item.name,
    value: item.id,
  }))
  if (!Array.isArray(props.modelValue) && props.modelValue != null && !result.some(item => item.value === props.modelValue)) {
    result.unshift({ label: `工作流 #${props.modelValue}（不可用）`, value: props.modelValue })
  }
  return result
}) // 选项；单选时，已选的工作流不在列表则保留编号

/** 格式化工作流编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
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
    :type="type"
    filterable
    @update:model-value="value => emit('update:modelValue', value as number | number[] | undefined)"
  />
</template>
