<script lang="ts" setup>
import type { ImChannelMaterialRespVO } from '@/api/im/manager/channel/material'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { ref, watch } from 'vue'

import { getSimpleManagerChannelMaterialList } from '@/api/im/manager/channel/material'

const props = withDefaults(defineProps<{
  modelValue?: number
  channelId?: number
  label?: string
  placeholder?: string
}>(), {
  label: '频道素材',
  placeholder: '请选择频道素材',
})

const emit = defineEmits<{
  'update:modelValue': [value?: number]
  'change': [item: ImChannelMaterialRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<ImChannelMaterialRespVO[]>([])

/** 更新素材 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 加载频道素材 */
async function loadOptions(channelId?: number) {
  options.value = channelId ? await getSimpleManagerChannelMaterialList(channelId) : []
  if (props.modelValue && !options.value.some(item => item.id === props.modelValue)) {
    handleUpdate(undefined)
  }
}

/** 格式化素材 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

watch(() => props.channelId, loadOptions, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="title"
    value-key="id"
    :placeholder="channelId ? placeholder : '请先选择频道'"
    :disabled="!channelId"
    all-option
    @update:model-value="handleUpdate"
  />
</template>
