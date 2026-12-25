<script lang="ts" setup>
import type { FmsAuxiliaryTypeRespVO } from '@/api/fms/config/auxiliary/type'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: number
  options: FmsAuxiliaryTypeRespVO[] // 父级已加载的辅助类别
  label?: string
  placeholder?: string
}>(), {
  label: '辅助类别',
  placeholder: '请选择辅助类别',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const columns = computed(() => props.options.map(item => ({
  label: item.name,
  value: item.id!,
})))

/** 更新辅助类别 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化辅助类别编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- FMS 辅助类别搜索选择器 -->
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
