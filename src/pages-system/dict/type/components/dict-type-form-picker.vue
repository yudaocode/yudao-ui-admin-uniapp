<script lang="ts" setup>
import type { DictTypeSimpleRespVO } from '@/api/system/dict/type'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleDictTypeList } from '@/api/system/dict/type'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: string
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '字典类型',
  labelWidth: '200rpx',
  placeholder: '请选择字典类型',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
  'change': [item: DictTypeSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<DictTypeSimpleRespVO[]>([])

/** 加载字典类型选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = buildStatusOptions(await getSimpleDictTypeList())
}

/** 更新字典类型 */
function handleUpdate(value?: string) {
  emit('update:modelValue', value)
}

/** 选择字典类型 */
function handleConfirm(value?: string) {
  emit('change', options.value.find(item => item.type === value))
}

/** 格式化字典类型 */
function format(value?: string | null) {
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
    :columns="options"
    label-key="name"
    value-key="type"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
  />
</template>
