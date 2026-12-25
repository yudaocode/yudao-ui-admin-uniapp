<script lang="ts" setup>
import type { PmsProjectMemberRespVO } from '@/api/pms/pm/project/member'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, ref, watch } from 'vue'

import { getProjectMemberList } from '@/api/pms/pm/project/member'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  projectId?: number // 所属项目编号，为空时无选项
  type?: 'radio' | 'checkbox'
  label?: string
  allLabel?: string
  placeholder?: string
}>(), {
  projectId: undefined,
  type: 'radio',
  label: '负责人',
  allLabel: '全部',
  placeholder: '请选择项目成员',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [item: PmsProjectMemberRespVO | undefined] // 选中项变化（单选），供父级拼接搜索文案
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const members = ref<PmsProjectMemberRespVO[]>([]) // 项目成员选项来源
const columns = computed(() => members.value.map(item => ({ label: item.nickname, value: item.userId }))) // 项目成员选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  emit('change', members.value.find(item => item.userId === value))
}

/** 格式化项目成员 */
function format(value?: number | number[]) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

watch(() => props.projectId, async (projectId) => {
  members.value = projectId ? await getProjectMemberList(projectId) : []
}, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    :all-option="type === 'radio'"
    :all-label="allLabel"
    :placeholder="placeholder"
    :type="type"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
