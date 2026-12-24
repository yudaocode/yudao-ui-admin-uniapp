<script lang="ts" setup>
import type { MemberLevelSimpleRespVO } from '@/api/member/level'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleLevelList } from '@/api/member/level'
import { CommonStatusEnum } from '@/utils/constants'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  label: '用户等级',
  placeholder: '请选择用户等级',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MemberLevelSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const options = ref<MemberLevelSimpleRespVO[]>([])

/** 更新用户等级编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(option => option.id === value))
}

/** 格式化用户等级编号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  options.value = await getSimpleLevelList(CommonStatusEnum.ENABLE)
})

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
    @update:model-value="handleUpdate"
  />
</template>
