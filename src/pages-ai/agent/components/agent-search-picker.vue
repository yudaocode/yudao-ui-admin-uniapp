<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { AiAgentRespVO } from '@/api/ai/agent'

import { onMounted, ref } from 'vue'

import { getAgentAdminSimpleList } from '@/api/ai/agent'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  status?: number // 状态，为空时不过滤
  ignoreLoadError?: boolean // 加载失败时按空列表处理
}>(), {
  label: 'Agent',
  ignoreLoadError: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const list = ref<AiAgentRespVO[]>([])

/** 更新 Agent 编号 */
function handleUpdate(value?: any) {
  emit('update:modelValue', value === '' ? undefined : value)
}

/** 格式化 Agent 名称：供搜索占位文案使用；不在列表中时回退为编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : `#${currentValue}`)
}

/** 初始化 */
onMounted(async () => {
  const request = getAgentAdminSimpleList(props.status)
  list.value = props.ignoreLoadError ? await request.catch(() => []) : await request
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- Agent 搜索选择项：控制台精简列表，包含同租户全部 Agent -->
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="list"
    label-key="name"
    value-key="id"
    filterable
    all-option
    @update:model-value="handleUpdate"
  />
</template>
