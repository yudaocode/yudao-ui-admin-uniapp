<script lang="ts" setup>
import type { PostSimpleRespVO } from '@/api/system/post'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { computed, onMounted, ref } from 'vue'

import { getSimplePostList } from '@/api/system/post'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  options?: PostSimpleRespVO[] // 父级已加载的岗位，传入后（含空数组）不再自查
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  disabled?: boolean
  clearable?: boolean
}>(), {
  options: undefined,
  label: '岗位',
  labelWidth: '220rpx',
  placeholder: '请选择岗位',
  prop: '',
  disabled: false,
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: PostSimpleRespVO | undefined] // 确认选择或清空
}>()

const pickerRef = ref<YdFormPickerExpose>()
const loadedList = ref<PostSimpleRespVO[]>([]) // 未传 options 时自查的岗位
const columns = computed(() => buildStatusOptions(props.options ?? loadedList.value)) // 停用项置底且不可选

/** 更新选中值 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 确认选择 */
function handleConfirm(value?: number) {
  emit('change', columns.value.find(item => item.id === value))
}

/** 清空选择 */
function handleClear() {
  emit('change', undefined)
}

/** 格式化选中值 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化 */
onMounted(async () => {
  if (props.options) {
    return
  }
  loadedList.value = await getSimplePostList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 岗位表单选择器 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue ?? undefined"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :disabled="disabled"
    :clearable="clearable"
    :columns="columns"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
    @confirm="handleConfirm"
    @clear="handleClear"
  />
</template>
