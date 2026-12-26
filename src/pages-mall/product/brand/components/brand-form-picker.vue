<!-- 商品品牌选择器：单选，自加载品牌列表，回写 brandId 给父组件 -->
<script lang="ts" setup>
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { parseId } from '@/utils/id'
import { getSimpleBrandList } from '@/api/mall/product/brand'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number // 已选品牌编号
  label?: string // 字段标题
  labelWidth?: string // 标题宽度
  prop?: string // wd-form 校验字段名
  placeholder?: string // 未选择时占位
  disabled?: boolean // 是否禁用
}>(), {
  label: '商品品牌',
  labelWidth: '200rpx',
  prop: '',
  placeholder: '请选择商品品牌',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<{ label: string, value: number, disabled: boolean }[]>([])

/** 格式化商品品牌编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 加载商品品牌列表（回显需要据此解析名称） */
onMounted(async () => {
  const list = await getSimpleBrandList()
  options.value = buildStatusOptions(list).map(item => ({
    label: item.name || String(item.id),
    value: parseId(item.id) as number,
    disabled: item.disabled,
  }))
})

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
    :columns="options"
    :placeholder="placeholder"
    :disabled="disabled"
    @update:model-value="value => emit('update:modelValue', parseId(value))"
  />
</template>
