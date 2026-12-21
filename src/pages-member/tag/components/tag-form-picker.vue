<script lang="ts" setup>
import type { MemberTagRespVO } from '@/api/member/tag'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleTagList } from '@/api/member/tag'
import { isIdType, parseId } from '@/utils/id'

const props = withDefaults(defineProps<{
  modelValue?: number[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  clearable?: boolean
}>(), {
  label: '用户标签',
  labelWidth: '180rpx',
  placeholder: '请选择用户标签',
  prop: '',
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<MemberTagRespVO[]>([])

/** 加载用户标签选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = await getSimpleTagList()
}

/** 更新用户标签编号 */
function handleUpdate(value?: number[]) {
  emit('update:modelValue', Array.isArray(value) ? value.map(parseId).filter(isIdType) : [])
}

/** 格式化用户标签编号 */
function format(value?: number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(loadOptions)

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
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    type="checkbox"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
