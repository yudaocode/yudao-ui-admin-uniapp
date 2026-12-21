<!-- AI 沙箱配置选择：Agent 表单用当前用户可用的配置，控制台筛选用全部配置（含已停用） -->
<script lang="ts" setup>
import type { AiSandboxConfigRespVO } from '@/api/ai/sandbox'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleSandboxConfigList, getUsableSandboxConfigSimpleList } from '@/api/ai/sandbox'

const props = withDefaults(defineProps<{
  modelValue?: number
  usable?: boolean // 是否只列当前用户可用的配置
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  usable: false,
  label: '沙箱配置',
  labelWidth: '220rpx',
  placeholder: '请选择沙箱配置',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<AiSandboxConfigRespVO[]>([])

/** 格式化沙箱配置编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  options.value = props.usable ? await getUsableSandboxConfigSimpleList() : await getSimpleSandboxConfigList()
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
    filterable
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="emit('update:modelValue', $event)"
  />
</template>
