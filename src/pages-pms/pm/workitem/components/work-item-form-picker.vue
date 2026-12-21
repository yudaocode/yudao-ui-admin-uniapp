<script lang="ts" setup>
import type { PmsWorkItemRespVO } from '@/api/pms/pm/workitem'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, watch } from 'vue'

import { getWorkItemPage } from '@/api/pms/pm/workitem'
import { getAllPageItems } from '@/utils/page'

const props = withDefaults(defineProps<{
  modelValue?: number
  projectId?: number // 所属项目编号
  type?: number // 工作项类型
  excludeId?: number // 排除的工作项编号（编辑时排除自身）
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  projectId: undefined,
  type: undefined,
  excludeId: undefined,
  label: '父级工作项',
  labelWidth: '220rpx',
  placeholder: '请选择工作项',
  prop: '',
  disabled: false,
  clearable: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: PmsWorkItemRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const workItems = ref<PmsWorkItemRespVO[]>([]) // 工作项选项来源

const columns = computed(() => workItems.value.map(item => ({
  label: `#${item.serialNumber} ${item.name}`,
  value: item.id,
}))) // 工作项选项：序号 + 标题

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
}

/** 选择确认 */
function handleConfirm(value: any) {
  emit('change', workItems.value.find(item => item.id === value))
}

/** 格式化工作项编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

watch(
  () => [props.projectId, props.type, props.excludeId],
  async () => {
    if (!props.projectId || !props.type) {
      workItems.value = []
      return
    }
    const items = await getAllPageItems((pageNo, pageSize) =>
      getWorkItemPage({ pageNo, pageSize, projectId: props.projectId, type: props.type }))
    workItems.value = items.filter(item => item.id !== props.excludeId)
  },
  { immediate: true },
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :columns="columns"
    :placeholder="placeholder"
    :disabled="disabled"
    :clearable="clearable"
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
  />
</template>
