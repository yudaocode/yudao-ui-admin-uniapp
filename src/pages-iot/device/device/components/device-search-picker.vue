<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import { ref, watch } from 'vue'

import { getSimpleDeviceList } from '@/api/iot/device/device'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
  deviceType?: number
  productId?: number
}>(), {
  label: '设备',
  placeholder: '请选择设备',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: IotDeviceRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<IotDeviceRespVO[]>([])

/** 加载设备选项 */
async function loadOptions() {
  options.value = await getSimpleDeviceList(props.deviceType, props.productId)
}

/** 更新设备编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化设备编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

watch(() => [props.deviceType, props.productId], loadOptions, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="deviceName"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
