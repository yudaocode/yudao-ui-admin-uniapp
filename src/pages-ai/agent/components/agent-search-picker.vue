<template>
  <!-- Agent 搜索选择项：控制台精简列表，包含同租户全部 Agent -->
  <yd-search-picker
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

<script lang="ts" setup>
import type { Agent } from '@/api/ai/agent'
import { onMounted, ref } from 'vue'
import { getAgentAdminSimpleList } from '@/api/ai/agent'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  status?: number // 状态，为空时不过滤
}>(), {
  label: 'Agent',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const list = ref<Pick<Agent, 'id' | 'name' | 'avatar'>[]>([]) // Agent 列表

/** 更新 Agent 编号 */
function handleUpdate(value?: any) {
  emit('update:modelValue', value === '' ? undefined : value)
}

/** 格式化 Agent 名称：供搜索占位文案使用 */
function format(value?: number) {
  return list.value.find(item => item.id === value)?.name || (value ? `#${value}` : '')
}

defineExpose({ format })

/** 初始化 */
onMounted(async () => {
  list.value = await getAgentAdminSimpleList(props.status)
})
</script>
