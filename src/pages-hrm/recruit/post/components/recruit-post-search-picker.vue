<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { HrmRecruitPostRespVO } from '@/api/hrm/recruit/post'

import { onMounted, ref } from 'vue'

import { getSimpleRecruitPostList } from '@/api/hrm/recruit/post'

interface RecruitPostOption extends HrmRecruitPostRespVO {
  pickerLabel: string
}

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '应聘职位',
  placeholder: '请选择应聘职位',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: HrmRecruitPostRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>() // 通用搜索选择器
const options = ref<RecruitPostOption[]>([]) // 职位选项

/** 加载招聘职位选项 */
async function loadOptions() {
  const list = await getSimpleRecruitPostList()
  options.value = list.filter(item => item.id != null).map(item => ({
    ...item,
    pickerLabel: item.deptName ? `${item.postName}（${item.deptName}）` : item.postName,
  }))
}

/** 更新职位编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化职位 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="pickerLabel"
    value-key="id"
    :placeholder="placeholder"
    filterable
    all-option
    @update:model-value="handleUpdate"
  />
</template>
