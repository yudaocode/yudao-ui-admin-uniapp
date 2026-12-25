<script lang="ts" setup>
import type { AiSandboxConfigRespVO } from '@/api/ai/sandbox'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleSandboxConfigList } from '@/api/ai/sandbox'

const props = withDefaults(defineProps<{
  modelValue?: number
  options?: AiSandboxConfigRespVO[] // 父级已加载的沙箱配置，传入后（含空数组）不再自查
  label?: string
}>(), {
  options: undefined,
  label: '沙箱配置',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const loadedList = ref<AiSandboxConfigRespVO[]>([]) // 未传 options 时自查的沙箱配置，含已停用
const columns = computed(() => props.options ?? loadedList.value)

/** 更新沙箱配置 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化沙箱配置编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedList.value = await getSimpleSandboxConfigList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- AI 沙箱配置搜索选择器 -->
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    label-key="name"
    value-key="id"
    filterable
    all-option
    @update:model-value="handleUpdate"
  />
</template>
