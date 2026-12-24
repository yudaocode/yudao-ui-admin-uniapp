<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { IotAlertConfigRespVO } from '@/api/iot/alert/config'

import { onMounted, ref } from 'vue'

import { getSimpleAlertConfigList } from '@/api/iot/alert/config'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '告警配置',
  placeholder: '请选择告警配置',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: IotAlertConfigRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<IotAlertConfigRespVO[]>([])

/** 更新告警配置 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化告警配置 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleAlertConfigList(CommonStatusEnum.ENABLE)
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
    @update:model-value="handleUpdate"
  />
</template>
