<script lang="ts" setup>
import type { AiModelRespVO } from '@/api/ai/model/model'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, ref, watch } from 'vue'

import { getSimpleModelList } from '@/api/ai/model/model'

const props = withDefaults(defineProps<{
  modelValue?: number
  modelType?: number
  providerId?: number // 模型供应商编号，传入时只展示该供应商的模型
  options?: AiModelRespVO[]
  excludePlatforms?: string[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  filterable?: boolean
}>(), {
  label: '模型',
  labelWidth: '220rpx',
  placeholder: '请选择模型',
  prop: '',
  disabled: false,
  clearable: false,
  filterable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: AiModelRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loadedOptions = ref<AiModelRespVO[]>([])
const pickerOptions = computed(() => {
  let options = props.options ?? loadedOptions.value
  if (props.providerId) {
    options = options.filter(item => item.providerId === props.providerId)
  }
  if (!props.excludePlatforms?.length) {
    return options
  }
  return options.filter(item => !props.excludePlatforms?.includes(item.platform || ''))
})

/** 加载模型选项 */
async function loadOptions() {
  if (props.options) {
    return
  }
  loadedOptions.value = await getSimpleModelList(props.modelType)
}

/** 更新模型 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择模型 */
function handleConfirm(value?: number) {
  emit('change', pickerOptions.value.find(item => item.id === value))
}

/** 清空模型 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化模型编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

watch(() => props.modelType, loadOptions, { immediate: true })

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
    :filterable="filterable"
    :columns="pickerOptions"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
