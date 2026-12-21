<script lang="ts" setup>
import type { IotOtaFirmwareRespVO } from '@/api/iot/ota/firmware'

import { computed, ref, watch } from 'vue'

import { getOtaFirmware } from '@/api/iot/ota/firmware'

import FirmwarePicker from './firmware-picker.vue'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '升级固件',
  labelWidth: '220rpx',
  placeholder: '请选择升级固件',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: IotOtaFirmwareRespVO | undefined]
  'confirm': [item: IotOtaFirmwareRespVO]
  'clear': []
}>()

const pickerRef = ref<InstanceType<typeof FirmwarePicker>>()
const selectedFirmware = ref<IotOtaFirmwareRespVO>()
const displayValue = computed(() => {
  if (selectedFirmware.value) {
    return [selectedFirmware.value.version, selectedFirmware.value.name].filter(Boolean).join(' / ')
  }
  return props.modelValue ? String(props.modelValue) : ''
})

/** 打开选择器 */
async function handleOpen() {
  if (props.disabled) {
    return
  }
  if (props.modelValue != null && selectedFirmware.value?.id !== props.modelValue) {
    await resolveFirmware(props.modelValue)
  }
  pickerRef.value?.open(selectedFirmware.value, props.modelValue)
}

/** 选择固件 */
function handleConfirm(item: IotOtaFirmwareRespVO) {
  if (item.id == null) {
    return
  }
  selectedFirmware.value = item
  emit('update:modelValue', item.id)
  emit('change', item)
  emit('confirm', item)
}

/** 清空固件 */
function handleClear() {
  if (props.disabled) {
    return
  }
  selectedFirmware.value = undefined
  emit('update:modelValue', undefined)
  emit('change', undefined)
  emit('clear')
}

/** 加载固件回显 */
async function resolveFirmware(id?: number) {
  if (id == null) {
    selectedFirmware.value = undefined
    return
  }
  if (selectedFirmware.value?.id === id) {
    return
  }
  try {
    const item = await getOtaFirmware(id)
    if (props.modelValue === id) {
      selectedFirmware.value = item ?? undefined
      if (!item) {
        emit('update:modelValue', undefined)
        emit('change', undefined)
      }
    }
  } catch {
    if (props.modelValue === id) {
      selectedFirmware.value = undefined
    }
  }
}

/** 格式化固件编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  if (currentValue == null) {
    return ''
  }
  if (selectedFirmware.value?.id === currentValue) {
    return [selectedFirmware.value.version, selectedFirmware.value.name].filter(Boolean).join(' / ')
  }
  return String(currentValue)
}

watch(
  () => props.modelValue,
  value => resolveFirmware(value),
  { immediate: true },
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <wd-form-item
    :title="label"
    :title-width="labelWidth"
    :prop="prop || undefined"
    :is-link="!disabled"
    :value="displayValue"
    :placeholder="placeholder"
    @click="handleOpen"
  />

  <FirmwarePicker
    ref="pickerRef"
    :clearable="clearable"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
