<script lang="ts" setup>
import type { PayAppSimpleRespVO } from '@/api/pay/app'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleAppList } from '@/api/pay/app'

const props = defineProps<{
  modelValue?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value?: number]
  'change': [name: string]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<PayAppSimpleRespVO[]>([])

/** 更新支付应用编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', value !== undefined ? options.value.find(item => item.id === value)?.name || '' : '')
}

/** 格式化支付应用编号 */
function format(value?: number | null) {
  const appId = arguments.length > 0 ? value : props.modelValue
  if (appId == null) {
    return ''
  }
  return pickerRef.value?.format(appId) || String(appId)
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleAppList().catch(() => [])
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    label="支付应用"
    :columns="options"
    label-key="name"
    value-key="id"
    all-option
    placeholder="请选择支付应用"
    @update:model-value="handleUpdate"
  />
</template>
