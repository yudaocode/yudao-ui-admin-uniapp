<script lang="ts" setup>
import type { ImChannelMaterialRespVO } from '@/api/im/manager/channel/material'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleManagerChannelMaterialList } from '@/api/im/manager/channel/material'

const props = withDefaults(defineProps<{
  modelValue?: number
  channelId?: number // 所属频道编号，为空时不能选择素材
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  label: '素材',
  labelWidth: '180rpx',
  placeholder: '请选择素材',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const toast = useToast()
const pickerRef = ref<YdFormPickerExpose>()
const options = ref<ImChannelMaterialRespVO[]>([]) // 所属频道下的素材

/** 打开前校验所属频道 */
function handleBeforeOpen() {
  if (!props.channelId) {
    toast.show('请先选择频道')
    return false
  }
  return true
}

/** 格式化素材编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 监听所属频道变化，重新加载素材 */
watch(() => props.channelId, async (channelId) => {
  options.value = []
  if (!channelId) {
    return
  }
  const list = await getSimpleManagerChannelMaterialList(channelId)
  // 等待期间切换了频道：丢弃响应
  if (channelId === props.channelId) {
    options.value = list
  }
}, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 频道素材表单选择器 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :columns="options"
    label-key="title"
    value-key="id"
    :placeholder="placeholder"
    :before-open="handleBeforeOpen"
    @update:model-value="value => emit('update:modelValue', value)"
  />
</template>
