<script lang="ts" setup>
import type { ImChannelRespVO } from '@/api/im/manager/channel'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleChannelList } from '@/api/im/manager/channel'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '所属频道',
  placeholder: '请选择频道',
})

const emit = defineEmits<{
  'update:modelValue': [value?: number]
  'change': [item: ImChannelRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<ImChannelRespVO[]>([])

/** 加载频道选项 */
async function loadOptions() {
  try {
    options.value = await getSimpleChannelList(CommonStatusEnum.ENABLE)
  } catch {
    options.value = []
  }
}

/** 更新频道 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化频道 */
function format(value?: number) {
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
    all-option
    @update:model-value="handleUpdate"
  />
</template>
