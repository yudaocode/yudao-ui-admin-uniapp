<script lang="ts" setup>
import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref, watch } from 'vue'

import { getSimpleProductList } from '@/api/erp/product/product'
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
  label: '产品',
  labelWidth: '220rpx',
  placeholder: '请选择产品',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: ErpProductRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<ErpProductRespVO[]>([])
let loadingPromise: Promise<void> | undefined // 加载中的产品请求

/** 加载产品选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  if (!loadingPromise) {
    loadingPromise = getSimpleProductList()
      .then((data) => {
        options.value = buildStatusOptions(data)
      })
      .finally(() => {
        loadingPromise = undefined
      })
  }
  try {
    await loadingPromise
  } catch {
    // 请求层负责提示；保留空选项以便下次打开重试。
  }
}

/** 打开前确保产品选项 */
function ensureOptions() {
  loadOptions()
}

/** 更新产品编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择产品 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空产品 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化产品编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 有绑定值时加载选项，用于回显 */
watch(
  () => props.modelValue,
  (value) => {
    if (value != null) {
      loadOptions()
    }
  },
  { immediate: true },
)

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
    :before-open="ensureOptions"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
