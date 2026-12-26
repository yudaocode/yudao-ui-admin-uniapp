<script lang="ts" setup>
import type { SmsChannelSimpleRespVO } from '@/api/system/sms/channel'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleSmsChannelList } from '@/api/system/sms/channel'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '短信渠道',
  placeholder: '请选择短信渠道',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: SmsChannelSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<SmsChannelSimpleRespVO[]>([])

/** 更新短信渠道 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化短信渠道 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleSmsChannelList()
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
    label-key="signature"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
