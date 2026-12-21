<!-- 文章分类选择器：单选，自加载文章分类列表，回写 categoryId 给父组件 -->
<script lang="ts" setup>
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { parseId } from '@/utils/id'
import { getSimpleArticleCategoryList } from '@/api/mall/promotion/article-category'

const props = withDefaults(defineProps<{
  modelValue?: number // 已选分类编号
  label?: string // 字段标题
  labelWidth?: string // 标题宽度
  prop?: string // wd-form 校验字段名
  placeholder?: string // 未选择时占位
  disabled?: boolean // 是否禁用
}>(), {
  label: '文章分类',
  labelWidth: '200rpx',
  prop: '',
  placeholder: '请选择文章分类',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const options = ref<{ label: string, value: number }[]>([])

/** 格式化文章分类编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 加载文章分类列表（回显需要据此解析分类名称） */
onMounted(async () => {
  const list = await getSimpleArticleCategoryList()
  options.value = list.map(item => ({ label: item.name || String(item.id), value: parseId(item.id) as number }))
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
