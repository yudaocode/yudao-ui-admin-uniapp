<script lang="ts" setup>
import type { FmsVoucherTemplateCategoryRespVO } from '@/api/fms/config/voucher-template-category'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

const props = withDefaults(defineProps<{
  categories: FmsVoucherTemplateCategoryRespVO[]
  modelValue?: number
  disabled?: boolean
  label?: string
  labelWidth?: string
  placeholder?: string
  prop?: string
}>(), {
  disabled: false,
  label: '模板分类',
  labelWidth: '180rpx',
  placeholder: '请选择模板分类',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const categoryOptions = computed(() =>
  props.categories.map(item => ({ label: item.name, value: item.id! })),
)
const selectedValue = computed({
  get: () => props.modelValue,
  set: (value: number | undefined) => emit('update:modelValue', value),
})

/** 格式化模板分类编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    v-model="selectedValue"
    :label="label"
    :label-width="labelWidth"
    :prop="prop"
    :columns="categoryOptions"
    :placeholder="placeholder"
    :disabled="disabled"
  />
</template>
