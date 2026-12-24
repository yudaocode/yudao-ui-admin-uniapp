<script lang="ts" setup>
import type { MesMdWorkshopRespVO } from '@/api/mes/md/workstation/workshop'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleWorkshopList } from '@/api/mes/md/workstation/workshop'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '车间',
  labelWidth: '220rpx',
  placeholder: '请选择车间',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MesMdWorkshopRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<MesMdWorkshopRespVO[]>([])

/** 加载车间选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = buildStatusOptions(await getSimpleWorkshopList())
}

/** 更新车间编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择车间 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空车间 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化车间编号 */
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
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
