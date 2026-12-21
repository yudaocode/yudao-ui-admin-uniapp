<script lang="ts" setup>
import type { AiHookRespVO } from '@/api/ai/hook'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleHookList } from '@/api/ai/hook'
import { getDictLabel } from '@/hooks/useDict'
import { DICT_TYPE } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number[]
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: 'Hook',
  labelWidth: '220rpx',
  placeholder: '请选择 Hook',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number[]]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loaded = ref(false) // 是否已加载列表：加载前不判断已选的 Hook 是否可用
const list = ref<AiHookRespVO[]>([]) // 已开启的 Hook
const selectedIds = computed(() => props.modelValue ?? [])
const unavailableIds = computed(() => loaded.value
  ? selectedIds.value.filter(id => !list.value.some(item => item.id === id))
  : []) // 已选用、但已停用或已删除的 Hook：保留选择，运行时跳过
const columns = computed(() => [
  ...list.value.map(item => ({
    label: `${item.name}（${getDictLabel(DICT_TYPE.AI_SCRIPT_TYPE, item.type)}）`,
    value: item.id,
  })),
  ...unavailableIds.value.map(id => ({ label: `Hook #${id}（已停用或已删除）`, value: id })),
])
const orderText = computed(() => selectedIds.value
  .map((id, index) => `${index + 1}. ${list.value.find(item => item.id === id)?.name ?? `Hook #${id}`}`)
  .join(' → ')) // 执行顺序：按选择顺序

/** 更新 Hook */
function handleUpdate(value?: number[]) {
  emit('update:modelValue', value ?? [])
}

/** 格式化 Hook 编号 */
function format(value?: number[] | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleHookList()
  loaded.value = true
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="selectedIds"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    type="checkbox"
    filterable
    :columns="columns"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
  <view v-if="selectedIds.length > 1" class="bg-white px-30rpx pb-16rpx text-22rpx text-[#999] leading-32rpx">
    执行顺序：{{ orderText }}
  </view>
</template>
