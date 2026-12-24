<script lang="ts" setup>
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleMailProviderList } from '@/api/oa/mail'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '邮箱服务',
  labelWidth: '200rpx',
  placeholder: '请选择邮箱服务',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<{ label: string, value: number, disabled?: boolean }[]>([])

/** 加载邮箱服务选项 */
async function loadOptions() {
  const providers = await getSimpleMailProviderList()
  options.value = buildStatusOptions(providers).map(item => ({ label: item.name, value: item.id!, disabled: item.disabled }))
}

/** 更新邮箱服务编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化邮箱服务编号 */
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
    :disabled="disabled"
    :columns="options"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
