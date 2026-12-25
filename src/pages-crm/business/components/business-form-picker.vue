<script lang="ts" setup>
import type { CrmBusinessRespVO } from '@/api/crm/business'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleBusinessList } from '@/api/crm/business'

const props = withDefaults(defineProps<{
  modelValue?: number | number[] | null
  options?: CrmBusinessRespVO[] // 父级已加载的商机，传入后（含空数组）不再查询和筛选
  type?: 'radio' | 'checkbox' // 选择类型；checkbox 绑定编号数组，不触发 change
  customerId?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  options: undefined,
  type: 'radio',
  label: '商机名称',
  labelWidth: '200rpx',
  placeholder: '请选择商机名称',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [item: CrmBusinessRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loadedList = ref<CrmBusinessRespVO[]>([])

const pickerOptions = computed(() => {
  if (props.options) {
    return props.options
  }
  return props.customerId
    ? loadedList.value.filter(item => item.customerId === props.customerId)
    : loadedList.value
}) // 当前客户下的可选商机

/** 加载商机选项 */
async function loadOptions() {
  if (props.options) {
    return
  }
  loadedList.value = (await getSimpleBusinessList()).filter(item => item.id != null)
}

/** 更新商机编号 */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
}

/** 选择商机 */
function handleConfirm(value?: number | number[]) {
  if (Array.isArray(value)) {
    return
  }
  emit('change', pickerOptions.value.find(item => item.id === value))
}

/** 清空商机 */
function handleClear() {
  if (props.type === 'checkbox') {
    return
  }
  emit('change', undefined)
}

/** 格式化商机编号 */
function format(value?: number | number[] | null) {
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
    :clearable="clearable"
    :type="type"
    :columns="pickerOptions"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
