<script lang="ts" setup>
import type { DictTypeSimpleRespVO } from '@/api/system/dict/type'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleDictTypeList } from '@/api/system/dict/type'

const props = withDefaults(defineProps<{
  modelValue?: string
  label?: string
  placeholder?: string
}>(), {
  label: '字典类型',
  placeholder: '请选择字典类型',
})

const emit = defineEmits<{
  'update:modelValue': [value: string | undefined]
  'change': [item: DictTypeSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<DictTypeSimpleRespVO[]>([])

/** 更新字典类型 */
function handleUpdate(value?: string) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.type === value))
}

/** 格式化字典类型 */
function format(value?: string) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || currentValue || ''
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleDictTypeList()
})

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
    value-key="type"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
