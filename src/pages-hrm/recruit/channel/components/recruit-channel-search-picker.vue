<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { HrmRecruitChannelRespVO } from '@/api/hrm/recruit/channel'

import { onMounted, ref } from 'vue'

import { getSimpleRecruitChannelList } from '@/api/hrm/recruit/channel'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '招聘渠道',
  placeholder: '请选择招聘渠道',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: HrmRecruitChannelRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>() // 通用搜索选择器
const options = ref<HrmRecruitChannelRespVO[]>([]) // 渠道选项

/** 加载招聘渠道选项 */
async function loadOptions() {
  options.value = buildStatusOptions(await getSimpleRecruitChannelList()).filter(item => !item.disabled)
}

/** 更新渠道编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化渠道 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(loadOptions)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    filterable
    all-option
    @update:model-value="handleUpdate"
  />
</template>
