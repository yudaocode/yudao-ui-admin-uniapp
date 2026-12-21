<!-- 库区搜索选择器 -->
<script lang="ts" setup>
import type { MesWmWarehouseLocationRespVO } from '@/api/mes/wm/warehouse/location'

import { computed, ref, watch } from 'vue'

import { parseId } from '@/utils/id'
import { getSimpleWarehouseLocationList } from '@/api/mes/wm/warehouse/location'

const props = withDefaults(defineProps<{
  modelValue?: number
  warehouseId?: number | null
  label?: string
  placeholder?: string
  disabledPlaceholder?: string
}>(), {
  label: '库区',
  placeholder: '请选择库区',
  disabledPlaceholder: '请先选择仓库',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MesWmWarehouseLocationRespVO | undefined]
}>()

const options = ref<MesWmWarehouseLocationRespVO[]>([])
const pickerValue = computed(() => props.modelValue)

/** 加载库区选项 */
async function loadOptions() {
  if (props.warehouseId == null) {
    options.value = []
    return
  }
  options.value = await getSimpleWarehouseLocationList(props.warehouseId) || []
}

/** 更新库区编号 */
function handleUpdate(value?: number) {
  const locationId = value
  emit('update:modelValue', locationId)
  emit('change', options.value.find(item => item.id === locationId))
}

/** 格式化库区编号 */
function format(id?: number | string) {
  const currentId = arguments.length > 0 ? id : props.modelValue
  if (currentId == null || currentId === '') {
    return ''
  }
  return options.value.find(item => item.id === parseId(currentId))?.name || String(currentId)
}

watch(
  () => props.warehouseId,
  () => loadOptions(),
  { immediate: true },
)

/** 有绑定值时加载选项，用于回显 */
watch(
  () => props.modelValue,
  (value) => {
    if (value != null) {
      loadOptions()
    }
  },
)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    :model-value="pickerValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="warehouseId != null ? placeholder : disabledPlaceholder"
    all-option
    @update:model-value="handleUpdate"
  />
</template>
