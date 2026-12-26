<script lang="ts" setup>
import type { DataSourceConfigRespVO } from '@/api/infra/data-source-config'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { onMounted, ref } from 'vue'

import { getDataSourceConfigList } from '@/api/infra/data-source-config'

const props = withDefaults(defineProps<{
  modelValue?: number // 选中的数据源编号
  label?: string // 字段标题
  prop?: string // wd-form 校验字段名
}>(), {
  label: '数据源',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
  'change': [value: number]
}>()

const pickerRef = ref<YdFormPickerExpose>()
const list = ref<DataSourceConfigRespVO[]>([])

/** 选中数据源（同步 v-model + 抛 change） */
function handleConfirm(value: number) {
  emit('update:modelValue', value)
  emit('change', value)
}

/** 格式化数据源编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

/** 初始化：加载列表，未选中时默认第一项 */
onMounted(async () => {
  list.value = await getDataSourceConfigList()
  if (props.modelValue == null && list.value[0]?.id != null) {
    handleConfirm(list.value[0].id)
  }
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 数据源选择器：自加载数据源列表，默认选中第一项 -->
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :prop="prop"
    :columns="list"
    label-key="name"
    value-key="id"
    @confirm="handleConfirm"
  />
</template>
