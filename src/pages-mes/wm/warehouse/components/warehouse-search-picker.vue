<script lang="ts" setup>
import type { MesWmWarehouseRespVO } from '@/api/mes/wm/warehouse'

import { computed, onMounted, ref, watch } from 'vue'

import { getSimpleWarehouseList } from '@/api/mes/wm/warehouse'
import { parseId } from '@/utils/id'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '仓库',
  placeholder: '请选择仓库',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MesWmWarehouseRespVO | undefined]
}>()

const options = ref<MesWmWarehouseRespVO[]>([])
const pickerValue = computed(() => props.modelValue)

/** 加载仓库选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = await getSimpleWarehouseList() || []
}

/** 更新仓库编号 */
function handleUpdate(value?: number) {
  const warehouseId = value
  emit('update:modelValue', warehouseId)
  emit('change', options.value.find(item => item.id === warehouseId))
}

/** 格式化仓库编号 */
function format(id?: number | string) {
  const currentId = arguments.length > 0 ? id : props.modelValue
  if (currentId == null || currentId === '') {
    return ''
  }
  return options.value.find(item => item.id === parseId(currentId))?.name || String(currentId)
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
  <yd-search-picker
    :model-value="pickerValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    all-option
    @update:model-value="handleUpdate"
  />
</template>
