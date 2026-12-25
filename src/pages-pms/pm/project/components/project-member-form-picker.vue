<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, ref, watch } from 'vue'

import { getProjectMemberList } from '@/api/pms/pm/project/member'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  projectId?: number // 所属项目编号，为空时无选项
  type?: 'radio' | 'checkbox'
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  projectId: undefined,
  type: 'radio',
  label: '负责人',
  labelWidth: '220rpx',
  placeholder: '请选择项目成员',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [value: number | number[] | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const members = ref<PmsProjectMemberRespVO[]>([]) // 项目成员选项来源
const columns = computed(() => {
  const selectedIds = Array.isArray(props.modelValue) ? props.modelValue : []
  return buildStatusOptions(members.value).map(item => ({
    label: item.nickname,
    value: item.userId,
    // 多选时，已选的停用成员允许取消选中
    disabled: item.disabled && !selectedIds.includes(item.userId),
  }))
})

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
}

/** 选择确认 */
function handleConfirm(value: any) {
  emit('change', value)
}

/** 格式化项目成员编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

watch(() => props.projectId, async (projectId) => {
  members.value = projectId ? await getProjectMemberList(projectId) : []
}, { immediate: true })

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
    :type="type"
    :clearable="clearable"
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
  />
</template>
