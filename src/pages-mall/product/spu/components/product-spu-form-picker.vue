<script lang="ts" setup>
import type { ProductSpuSimpleRespVO } from '@/api/mall/product/spu'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleSpuList } from '@/api/mall/product/spu'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '商品',
  labelWidth: '220rpx',
  placeholder: '请选择商品',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: ProductSpuSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<ProductSpuSimpleRespVO[]>([])

/** 加载商品选项 */
async function loadOptions() {
  try {
    options.value = await getSimpleSpuList()
  } catch {
    options.value = []
  }
}

/** 打开前确保商品选项 */
function ensureOptions() {
  if (options.value.length === 0) {
    loadOptions()
  }
}

/** 更新商品编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择商品 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化商品编号 */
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
    @confirm="handleConfirm"
  />
</template>
