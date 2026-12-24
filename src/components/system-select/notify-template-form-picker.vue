<script lang="ts" setup>
import type { NotifyTemplateSimpleRespVO } from '@/api/system/notify/template'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleNotifyTemplateList } from '@/api/system/notify/template'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: string
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '站内信模板',
  labelWidth: '220rpx',
  placeholder: '请选择站内信模板',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<NotifyTemplateSimpleRespVO[]>([])

/** 加载站内信模板选项 */
async function loadOptions() {
  try {
    options.value = buildStatusOptions(await getSimpleNotifyTemplateList())
  } catch {
    options.value = []
  }
}

/** 打开前确保模板选项 */
function ensureOptions() {
  if (options.value.length === 0) {
    loadOptions()
  }
}

/** 更新模板编码 */
function handleUpdate(value?: string) {
  emit('update:modelValue', value)
}

/** 格式化模板编码 */
function format(value?: string) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || currentValue || ''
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
    :disabled="disabled"
    :columns="options"
    label-key="name"
    value-key="code"
    :placeholder="placeholder"
    :before-open="ensureOptions"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
