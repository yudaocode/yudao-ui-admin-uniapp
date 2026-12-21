<script lang="ts" setup>
import type { MemberTagRespVO } from '@/api/member/tag'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleTagList } from '@/api/member/tag'
import { isIdType, parseId } from '@/utils/id'

const props = withDefaults(defineProps<{
  modelValue?: number[]
  label?: string
  placeholder?: string
}>(), {
  label: '用户标签',
  placeholder: '请选择用户标签',
})

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<MemberTagRespVO[]>([])

/** 更新用户标签编号 */
function handleUpdate(value?: number[]) {
  emit('update:modelValue', Array.isArray(value) ? value.map(parseId).filter(isIdType) : [])
}

/** 格式化用户标签编号 */
function format(value?: number[]) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue?.join('、') || '')
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleTagList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    type="checkbox"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
