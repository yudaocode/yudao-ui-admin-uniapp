<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { IotDeviceGroupRespVO } from '@/api/iot/device/group'

import { onMounted, ref } from 'vue'

import { getSimpleDeviceGroupList } from '@/api/iot/device/group'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '设备分组',
  placeholder: '请选择设备分组',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: IotDeviceGroupRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<IotDeviceGroupRespVO[]>([])

/** 更新设备分组 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化设备分组 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleDeviceGroupList(CommonStatusEnum.ENABLE)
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
