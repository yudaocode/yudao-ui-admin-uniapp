<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { IotProductRespVO } from '@/api/iot/product/product'

import { computed, ref, watch } from 'vue'

import { getSimpleProductList } from '@/api/iot/product/product'
import { parseId } from '@/utils/id'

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
}>(), {
  label: '产品',
  placeholder: '请选择产品',
  prop: '',
  labelWidth: '200rpx',
  type: 'radio',
  disabled: false,
})
const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | string | undefined]
  'change': [items: IotProductRespVO[]]
}>()

const productOptions = ref<IotProductRespVO[]>([])
const selectedValue = ref<PickerValue | ''>(props.type === 'checkbox' ? [] : '')
const pickerRef = ref<SelectPickerInstance>()
const resolvedColumns = computed<Record<string, any>[]>(() => props.columns ?? productOptions.value)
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

/** 加载产品选项 */
async function loadOptions() {
  if (props.columns !== undefined) {
    return
  }
  productOptions.value = await getSimpleProductList(props.deviceType)
}

/** 查找选项文本 */
function findLabel(value: number | string | undefined) {
  if (value === undefined || value === null || value === '') {
    return ''
  }
  const id = parseId(value)
  return resolvedColumns.value.find(item => item.id != null && item.id === id)?.name || String(value)
}

/** 格式化产品编号 */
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
  const nextValue = value === '' ? undefined : value
  emit('update:modelValue', nextValue)
  const ids = Array.isArray(nextValue) ? nextValue : nextValue == null ? [] : [nextValue]
  emit('change', resolvedColumns.value.filter(item => item.id != null && ids.some(id => parseId(id) === item.id)) as IotProductRespVO[])
}

watch(() => props.deviceType, loadOptions, { immediate: true })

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
