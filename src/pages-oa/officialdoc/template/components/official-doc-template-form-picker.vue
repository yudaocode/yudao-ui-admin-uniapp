<script lang="ts" setup>
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleOfficialDocTemplateList } from '@/api/oa/officialdoc/template'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  label: '套红模板',
  labelWidth: '200rpx',
  placeholder: '请选择套红模板',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'confirm': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<{ label: string, value: number }[]>([])

/** 加载套红模板选项 */
async function loadOptions() {
  options.value = (await getSimpleOfficialDocTemplateList())
    .map(item => ({ label: item.name || '', value: item.id }))
}

/** 更新套红模板编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 确认选择套红模板 */
function handleConfirm(value?: number) {
  emit('confirm', value)
}

/** 格式化套红模板编号 */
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
    :columns="options"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
  />
</template>
