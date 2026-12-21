<script lang="ts" setup>
import type { AiSensitiveWordConfigRespVO } from '@/api/ai/safety'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleSensitiveWordConfigList } from '@/api/ai/safety'
import { getDictLabel } from '@/hooks/useDict'
import { DICT_TYPE } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '敏感词配置',
  labelWidth: '220rpx',
  placeholder: '请选择敏感词配置',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const list = ref<AiSensitiveWordConfigRespVO[]>([]) // 已开启的敏感词配置，不含敏感词
const columns = computed(() => list.value.map(item => ({
  label: `${item.name}（${getDictLabel(DICT_TYPE.AI_SENSITIVE_WORD_CATEGORY, item.category)} · ${getDictLabel(DICT_TYPE.AI_SENSITIVE_WORD_ACTION, item.action)}）`,
  value: item.id,
})))

/** 更新敏感词配置 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化敏感词配置编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleSensitiveWordConfigList()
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
    filterable
    :columns="columns"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
