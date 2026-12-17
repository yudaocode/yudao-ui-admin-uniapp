<!-- AI 消息渠道选择：当前用户可用的渠道（自己的、已启用的） -->
<script lang="ts" setup>
import type { AiChannelRespVO } from '@/api/ai1/channel'

import { onMounted, ref } from 'vue'

import { getSimpleChannelList } from '@/api/ai1/channel'

withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  label: '消息渠道',
  labelWidth: '220rpx',
  placeholder: '请选择消息渠道',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const options = ref<AiChannelRespVO[]>([])

/** 加载渠道选项 */
onMounted(async () => {
  options.value = await getSimpleChannelList()
})
</script>

<template>
  <yd-form-picker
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
