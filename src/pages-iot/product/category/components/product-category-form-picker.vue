<script lang="ts" setup>
import type { IotProductCategoryRespVO } from '@/api/iot/product/category'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleProductCategoryList } from '@/api/iot/product/category'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '产品分类',
  labelWidth: '220rpx',
  placeholder: '请选择产品分类',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<IotProductCategoryRespVO[]>([])

/** 加载产品分类选项 */
async function loadOptions() {
  try {
    options.value = buildStatusOptions(await getSimpleProductCategoryList())
  } catch {
    options.value = []
  }
}

/** 打开前确保分类选项 */
function ensureOptions() {
  if (options.value.length === 0) {
    loadOptions()
  }
}

/** 更新产品分类编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化产品分类编号 */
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
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    :before-open="ensureOptions"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
