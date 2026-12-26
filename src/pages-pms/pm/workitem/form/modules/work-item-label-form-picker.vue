<script lang="ts" setup>
import type { PmsWorkItemLabelRespVO } from '@/api/pms/pm/workitem/label'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted } from 'vue'

import { getWorkItemLabelList } from '@/api/pms/pm/workitem/label'

const props = withDefaults(defineProps<{
  modelValue?: number[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '标签',
  labelWidth: '220rpx',
  placeholder: '请选择标签',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const labels = ref<PmsWorkItemLabelRespVO[]>([]) // 标签选项来源

const columns = computed(() => labels.value.map(item => ({ label: item.name, value: item.id }))) // 标签选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value ?? [])
}

/** 刷新标签选项（标签管理后调用） */
async function reload() {
  labels.value = await getWorkItemLabelList()
}

/** 格式化标签编号 */
function format(value?: number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(reload)

/** format 供父组件获取选项的显示文本 */
defineExpose({ reload, format })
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
    type="checkbox"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
