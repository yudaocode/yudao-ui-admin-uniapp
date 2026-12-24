<script lang="ts" setup>
import type { TenantPackageSimpleRespVO } from '@/api/system/tenant/package'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleTenantPackageList } from '@/api/system/tenant/package'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '租户套餐',
  labelWidth: '200rpx',
  placeholder: '请选择租户套餐',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: TenantPackageSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<TenantPackageSimpleRespVO[]>([])
let loadingPromise: Promise<void> | undefined // 加载中的套餐请求

/** 加载租户套餐选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  if (!loadingPromise) {
    loadingPromise = getSimpleTenantPackageList()
      .then((data) => {
        options.value = buildStatusOptions(data)
      })
      .finally(() => {
        loadingPromise = undefined
      })
  }
  await loadingPromise
}

/** 更新租户套餐编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化租户套餐编号 */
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
    filterable
    @update:model-value="handleUpdate"
  />
</template>
