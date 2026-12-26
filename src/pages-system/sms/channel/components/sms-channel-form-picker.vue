<script lang="ts" setup>
import type { SmsChannelSimpleRespVO } from '@/api/system/sms/channel'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleSmsChannelList } from '@/api/system/sms/channel'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '短信渠道',
  labelWidth: '200rpx',
  placeholder: '请选择短信渠道',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: SmsChannelSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<SmsChannelSimpleRespVO[]>([])

/** 加载短信渠道选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = buildStatusOptions(await getSimpleSmsChannelList())
}

/** 更新短信渠道 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择短信渠道 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空短信渠道 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化短信渠道编号 */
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
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :columns="options"
    label-key="signature"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
