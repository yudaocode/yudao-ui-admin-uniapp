<script lang="ts" setup>
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref, watch } from 'vue'

import { getRecruitChannel, getSimpleRecruitChannelList } from '@/api/hrm/recruit/channel'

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
const selectedChannel = ref<HrmRecruitChannelRespVO>() // 已停用当前值回显

const options = computed(() => {
  const list = channelList.value.filter(
    item => item.id != null && !props.excludeIds.includes(item.id),
  )
  const current = selectedChannel.value
  if (
    current?.id == null
    || props.excludeIds.includes(current.id)
    || list.some(item => item.id === current.id)
  ) {
    return list
  }
  return [current, ...list]
}) // 排除指定渠道，并补回当前停用值

/** 加载招聘渠道选项 */
async function loadOptions() {
  channelList.value = await getSimpleRecruitChannelList()
  await ensureSelectedChannel()
}

/** 补充当前选中的停用渠道，支持回显 */
async function ensureSelectedChannel() {
  const channelId = props.modelValue
  selectedChannel.value = undefined
  if (channelId == null || channelList.value.some(item => item.id === channelId)) {
    return
  }
  const channel = await getRecruitChannel(channelId)
  if (props.modelValue === channelId && channel?.id === channelId) {
    selectedChannel.value = channel
  }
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

watch(() => props.modelValue, () => {
  ensureSelectedChannel()
})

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
