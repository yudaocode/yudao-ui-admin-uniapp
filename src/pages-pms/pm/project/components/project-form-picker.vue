<script lang="ts" setup>
import type { PmsProjectRespVO } from '@/api/pms/pm/project'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getProjectPage } from '@/api/pms/pm/project'
import { getAllPageItems } from '@/utils/page'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '所属项目',
  labelWidth: '220rpx',
  placeholder: '请选择项目',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: PmsProjectRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const projects = ref<PmsProjectRespVO[]>([]) // 项目选项来源
const columns = computed(() => projects.value.map(item => ({ label: item.name, value: item.id }))) // 项目选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
}

/** 选择确认 */
function handleConfirm(value: any) {
  emit('change', projects.value.find(item => item.id === value))
}

/** 格式化项目编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  projects.value = await getAllPageItems((pageNo, pageSize) => getProjectPage({ pageNo, pageSize }))
})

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
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
  />
</template>
