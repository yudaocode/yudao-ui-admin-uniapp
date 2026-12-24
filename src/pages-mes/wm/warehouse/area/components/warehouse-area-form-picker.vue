<!-- 库位表单选择器 -->
<script lang="ts" setup>
import type { MesWmWarehouseAreaRespVO } from '@/api/mes/wm/warehouse/area'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleWarehouseAreaList } from '@/api/mes/wm/warehouse/area'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  locationId?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '库位',
  labelWidth: '220rpx',
  placeholder: '请选择库位',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MesWmWarehouseAreaRespVO | undefined]
}>()

const toast = useToast()
const pickerRef = ref<YdFormPickerExpose>()
const options = ref<MesWmWarehouseAreaRespVO[]>([])
const columns = computed(() => buildStatusOptions(options.value)) // 下拉选项，停用项置底并禁用
const loading = ref(false)

/** 加载库位选项 */
async function loadOptions() {
  const locationId = props.locationId
  if (!locationId) {
    options.value = []
    loading.value = false
    return
  }
  loading.value = true
  try {
    const list = await getSimpleWarehouseAreaList(locationId)
    if (locationId === props.locationId) {
      options.value = list
    }
  } finally {
    if (locationId === props.locationId) {
      loading.value = false
    }
  }
}

/** 打开前校验库区 */
function beforeOpenPicker() {
  if (!props.locationId) {
    toast.warning('请先选择库区')
    return false
  }
  if (loading.value) {
    toast.show('库位加载中')
    return false
  }
  return true
}

/** 更新库位编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择库位 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空库位 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化库位编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

watch(
  () => props.locationId,
  () => loadOptions(),
  { immediate: true },
)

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
    :columns="columns"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    :before-open="beforeOpenPicker"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
