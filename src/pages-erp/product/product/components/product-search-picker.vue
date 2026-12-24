<script lang="ts" setup>
import type { ErpProductRespVO } from '@/api/erp/product/product'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleProductList } from '@/api/erp/product/product'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '产品',
  placeholder: '请选择产品',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: ErpProductRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<ErpProductRespVO[]>([])
let loadingPromise: Promise<void> | undefined // 加载中的产品请求

/** 加载产品选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  if (!loadingPromise) {
    loadingPromise = getSimpleProductList(CommonStatusEnum.ENABLE)
      .then((data) => {
        options.value = data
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
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化产品编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    :before-open="ensureOptions"
    @update:model-value="handleUpdate"
  />
</template>
