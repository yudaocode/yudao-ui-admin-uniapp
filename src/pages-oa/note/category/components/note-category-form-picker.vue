<script lang="ts" setup>
import type { OaNoteCategoryRespVO } from '@/api/oa/note/category'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleNoteCategoryList } from '@/api/oa/note/category'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  clearable?: boolean
}>(), {
  label: '笔记目录',
  labelWidth: '200rpx',
  placeholder: '请选择笔记目录',
  prop: '',
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<OaNoteCategoryRespVO[]>([])

/** 加载笔记目录选项 */
async function loadOptions() {
  options.value = await getSimpleNoteCategoryList()
}

/** 更新笔记目录编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化笔记目录编号 */
function format(value?: number | null) {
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
    :model-value="modelValue ?? undefined"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
