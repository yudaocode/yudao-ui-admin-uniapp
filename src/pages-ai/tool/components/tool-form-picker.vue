<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai/tool'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleToolList } from '@/api/ai/tool'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  options?: (AiToolRespVO & { disabled?: boolean })[] // 父级已加载的工具，传入时（含空数组）不再查询
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  type?: 'radio' | 'checkbox'
  showCode?: boolean // 选项是否展示工具编码
}>(), {
  label: '工具',
  labelWidth: '220rpx',
  placeholder: '请选择工具',
  prop: '',
  disabled: false,
  clearable: false,
  type: 'radio',
  showCode: true,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [items: AiToolRespVO[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const list = ref<AiToolRespVO[]>([]) // 自行加载的工具：本人的，或已公开且启用的
const pickerOptions = computed(() => props.options ?? list.value)
const columns = computed(() => pickerOptions.value.map((item: AiToolRespVO & { disabled?: boolean }) => ({
  label: props.showCode ? `${item.name}（${item.code}）` : item.name,
  value: item.id,
  disabled: item.disabled,
})))

/** 更新工具 */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
  const ids = Array.isArray(value) ? value : value == null ? [] : [value]
  emit('change', pickerOptions.value.filter(item => ids.includes(item.id)))
}

/** 格式化工具编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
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
