<script lang="ts" setup>
import type { YdFormPickerExpose } from '@/components/yudao-ui/yd-form-picker/types'

import { onMounted, ref } from 'vue'

import { getCategoryList } from '@/api/mall/product/category'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  label: '上级分类',
  labelWidth: '220rpx',
  placeholder: '请选择',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value?: number]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<{ id?: number, name: string }[]>([]) // 顶级分类和一级分类

/** 更新分类编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 加载分类选项 */
async function loadOptions() {
  const list = await getCategoryList({ parentId: 0 })
  options.value = [{ id: 0, name: '顶级分类' }, ...buildStatusOptions(list)]
}

/** 格式化分类编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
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
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
