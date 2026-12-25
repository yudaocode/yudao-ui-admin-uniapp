<script lang="ts" setup>
import type { FmsAuxiliaryItemRespVO } from '@/api/fms/config/auxiliary/item'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, ref } from 'vue'

const props = withDefaults(defineProps<{
  modelValue?: number
  options: FmsAuxiliaryItemRespVO[] // 父级已加载的辅助项目
  label?: string
  placeholder?: string
  allOption?: boolean // 是否展示「全部」项
}>(), {
  label: '辅助项目',
  placeholder: '请选择辅助项目',
  allOption: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const columns = computed(() => props.options.map(item => ({
  label: `${item.code} ${item.name}`,
  value: item.id!,
})))

/** 更新辅助项目 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化辅助项目编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- FMS 辅助项目搜索选择器 -->
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    :all-option="allOption"
    all-label="全部项目"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
