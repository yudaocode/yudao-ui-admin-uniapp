<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { IotDeviceGroupRespVO } from '@/api/iot/device/group'

import { computed, ref, watch } from 'vue'

import { getSimpleDeviceGroupList } from '@/api/iot/device/group'
import { buildStatusOptions } from '@/utils/format'

type PickerValue = number | string | number[]

const props = withDefaults(defineProps<{
  modelValue?: number | number[] | string
  columns?: Record<string, any>[]
  label?: string
  placeholder?: string
  prop?: string
  labelWidth?: string
  type?: 'checkbox' | 'radio'
  disabled?: boolean
}>(), {
  label: '设备分组',
  placeholder: '请选择设备分组',
  prop: '',
  labelWidth: '200rpx',
  type: 'checkbox',
  disabled: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | string | undefined]
}>()

const groupOptions = ref<IotDeviceGroupRespVO[]>([])
const selectedValue = ref<PickerValue | ''>(props.type === 'checkbox' ? [] : '')
const pickerRef = ref<SelectPickerInstance>()
const resolvedColumns = computed<Record<string, any>[]>(() => buildStatusOptions<Record<string, any>>(props.columns ?? groupOptions.value))
const selectedLabel = computed(() => format(selectedValue.value))

watch(
  () => [props.modelValue, props.type] as const,
  ([value]) => {
    selectedValue.value = props.type === 'checkbox'
      ? (Array.isArray(value) ? value : [])
      : (value ?? '')
  },
  { immediate: true },
)

/** 加载设备分组选项 */
async function loadOptions() {
  if (props.columns !== undefined) {
    return
  }
  groupOptions.value = await getSimpleDeviceGroupList()
}

/** 查找选项文本 */
function findLabel(value: number | string | undefined) {
  if (value === undefined || value === null || value === '') {
    return ''
  }
  return resolvedColumns.value.find(item => String(item.id) === String(value))?.name || String(value)
}

/** 格式化设备分组编号 */
function format(value?: PickerValue | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  if (Array.isArray(currentValue)) {
    return currentValue.map(item => findLabel(item)).filter(Boolean).join('、')
  }
  return currentValue == null ? '' : findLabel(currentValue)
}

/** 打开选择器 */
function handleOpen() {
  if (props.disabled) {
    return
  }
  pickerRef.value?.open()
}

/** 选择确认 */
function handleConfirm({ value }: { value: PickerValue }) {
  emit('update:modelValue', value === '' ? undefined : value)
}

watch(() => props.columns, loadOptions, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <wd-form-item
    :title="label"
    :title-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    is-link
    :value="selectedLabel"
    :placeholder="placeholder"
    @click="handleOpen"
  />

  <wd-select-picker
    ref="pickerRef"
    v-model="selectedValue"
    :title="label"
    :columns="resolvedColumns"
    value-key="id"
    label-key="name"
    :type="type"
    filterable
    root-portal
    @confirm="handleConfirm"
  />
</template>
