<script lang="ts" setup>
import type { MemberGroupSimpleRespVO } from '@/api/member/group'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleGroupList } from '@/api/member/group'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  clearable?: boolean
}>(), {
  label: '用户分组',
  labelWidth: '180rpx',
  placeholder: '请选择用户分组',
  prop: '',
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: MemberGroupSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<MemberGroupSimpleRespVO[]>([])

/** 加载用户分组选项 */
async function loadOptions() {
  if (options.value.length > 0) {
    return
  }
  options.value = buildStatusOptions(await getSimpleGroupList())
}

/** 更新用户分组编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 选择用户分组 */
function handleConfirm(value?: number) {
  emit('change', options.value.find(option => option.id === value))
}

/** 清空用户分组 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化用户分组编号 */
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
    :model-value="modelValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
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
