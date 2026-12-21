<script lang="ts" setup>
import type { MailAccountSimpleRespVO } from '@/api/system/mail/account'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleMailAccountList } from '@/api/system/mail/account'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '邮箱账号',
  placeholder: '请选择邮箱账号',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MailAccountSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<MailAccountSimpleRespVO[]>([])

/** 更新邮箱账号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化邮箱账号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleMailAccountList()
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
    label-key="mail"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
