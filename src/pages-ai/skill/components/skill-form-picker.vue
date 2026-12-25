<script lang="ts" setup>
import type { AiSkillRespVO } from '@/api/ai/skill'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleSkillList } from '@/api/ai/skill'

const props = withDefaults(defineProps<{
  modelValue?: number | number[]
  options?: AiSkillRespVO[] // 父级已加载的技能，传入时（含空数组）不再查询
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  type?: 'radio' | 'checkbox'
  filterable?: boolean
}>(), {
  label: '技能',
  labelWidth: '220rpx',
  placeholder: '请选择技能',
  prop: '',
  disabled: false,
  clearable: false,
  type: 'radio',
  filterable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | number[] | undefined]
  'change': [items: AiSkillRespVO[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loadedOptions = ref<AiSkillRespVO[]>([]) // 自行加载的技能：只包含启用的技能
const pickerOptions = computed(() => props.options ?? loadedOptions.value)

/** 更新技能 */
function handleUpdate(value?: number | number[]) {
  emit('update:modelValue', value)
  const ids = Array.isArray(value) ? value : value == null ? [] : [value]
  emit('change', pickerOptions.value.filter(item => item.id != null && ids.includes(item.id)))
}

/** 格式化技能编号 */
function format(value?: number | number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedOptions.value = await getSimpleSkillList()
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
    :disabled="disabled"
    :clearable="clearable"
    :type="type"
    :filterable="filterable"
    :columns="pickerOptions"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
