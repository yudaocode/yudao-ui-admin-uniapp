<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { IotDeviceRespVO } from '@/api/iot/device/device'

import { computed, ref, watch } from 'vue'

import { getSimpleDeviceList } from '@/api/iot/device/device'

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
  deviceType?: number
  productId?: number
}>(), {
  label: '设备',
  placeholder: '请选择设备',
  prop: '',
  labelWidth: '200rpx',
  type: 'radio',
  disabled: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | string | undefined]
}>()

const deviceOptions = ref<IotDeviceRespVO[]>([])
const selectedValue = ref<PickerValue | ''>(props.type === 'checkbox' ? [] : '')
const pickerRef = ref<SelectPickerInstance>()
const resolvedColumns = computed<Record<string, any>[]>(() => props.columns ?? deviceOptions.value)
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

/** 加载设备选项 */
async function loadOptions() {
  if (props.columns !== undefined) {
    return
  }
  deviceOptions.value = await getSimpleDeviceList(props.deviceType, props.productId)
}

/** 查找选项文本 */
function findLabel(value: number | string | undefined) {
  if (value === undefined || value === null || value === '') {
    return ''
  }
  return resolvedColumns.value.find(item => String(item.id) === String(value))?.deviceName || String(value)
}

/** 格式化设备编号 */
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

watch(() => [props.deviceType, props.productId], loadOptions, { immediate: true })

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
  >
    <template v-if="$slots.suffix" #default>
      <!-- 选中值后的附加内容，如问号说明 -->
      <view class="flex items-center gap-12rpx">
        <text class="min-w-0 flex-1" :class="{ 'text-[#999]': !selectedLabel }">{{ selectedLabel || placeholder }}</text>
        <slot name="suffix" />
      </view>
    </template>
  </wd-form-item>

  <wd-select-picker
    ref="pickerRef"
    v-model="selectedValue"
    :title="label"
    :columns="resolvedColumns"
    value-key="id"
    label-key="deviceName"
    :type="type"
    filterable
    root-portal
    @confirm="handleConfirm"
  />
</template>
