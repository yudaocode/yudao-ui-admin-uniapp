<script lang="ts" setup>
import type { OaContactCategoryRespVO } from '@/api/oa/contact/category'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getSimpleContactCategoryList } from '@/api/oa/contact/category'

const props = withDefaults(defineProps<{
  modelValue?: number | null
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
  clearable?: boolean
}>(), {
  label: '分类名称',
  labelWidth: '200rpx',
  placeholder: '请选择分类',
  prop: '',
  clearable: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<OaContactCategoryRespVO[]>([])

/** 加载联系人分类选项 */
async function loadOptions() {
  options.value = await getSimpleContactCategoryList()
}

/** 更新联系人分类编号 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
}

/** 格式化联系人分类编号 */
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
    :clearable="clearable"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    @update:model-value="handleUpdate"
  />
</template>
