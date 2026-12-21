<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai/tool'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleToolList } from '@/api/ai/tool'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  type?: 'radio' | 'checkbox'
}>(), {
  label: '工具',
  labelWidth: '220rpx',
  placeholder: '请选择工具',
  prop: '',
  disabled: false,
  clearable: false,
  type: 'radio',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [items: AiToolRespVO[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const list = ref<AiToolRespVO[]>([]) // 当前用户可用的工具：本人的，或已公开且启用的
const columns = computed(() => list.value.map(item => ({
  label: `${item.name}（${item.code}）`,
  value: item.id,
})))

/** 更新工具 */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
  const ids = Array.isArray(value) ? value : value == null ? [] : [value]
  emit('change', list.value.filter(item => ids.includes(item.id)))
}

/** 格式化工具编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleToolList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="props.modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :type="type"
    filterable
    :columns="columns"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
