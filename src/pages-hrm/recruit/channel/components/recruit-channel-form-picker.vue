<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimpleRecruitChannelList } from '@/api/hrm/recruit/channel'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
  excludeIds?: number[]
}>(), {
  label: '招聘渠道',
  labelWidth: '180rpx',
  placeholder: '请选择招聘渠道',
  prop: '',
  disabled: false,
  clearable: true,
  excludeIds: () => [],
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: HrmRecruitChannelRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const channelList = ref<HrmRecruitChannelRespVO[]>([]) // 可选项

const options = computed(() => buildStatusOptions(
  channelList.value.filter(item => !props.excludeIds.includes(item.id)),
)) // 排除指定渠道，停用项置底并禁选

/** 加载招聘渠道选项 */
async function loadOptions() {
  channelList.value = await getSimpleRecruitChannelList()
}

/** 更新渠道编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择渠道 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(item => item.id === value))
}

/** 清空渠道 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化招聘渠道编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue ?? undefined"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    filterable
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
