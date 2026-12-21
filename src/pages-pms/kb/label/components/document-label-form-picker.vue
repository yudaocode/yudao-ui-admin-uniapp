<script lang="ts" setup>
import type { PmsKnowledgeDocumentLabelRespVO } from '@/api/pms/kb/content/document/label'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getKnowledgeDocumentLabelList } from '@/api/pms/kb/content/document/label'

const props = withDefaults(defineProps<{
  modelValue?: number[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
}>(), {
  label: '标签',
  labelWidth: '220rpx',
  placeholder: '请选择标签',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const labels = ref<PmsKnowledgeDocumentLabelRespVO[]>([]) // 标签选项来源

const columns = computed(() => labels.value.map(item => ({ label: item.name, value: item.id }))) // 标签选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value ?? [])
}

/** 格式化标签编号 */
function format(value?: number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  labels.value = await getKnowledgeDocumentLabelList()
})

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
    :columns="columns"
    :placeholder="placeholder"
    :disabled="disabled"
    type="checkbox"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
