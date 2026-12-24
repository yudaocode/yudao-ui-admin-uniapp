<script lang="ts" setup>
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { buildFmsSubjectOptions } from '@/pages-fms/utils'
import { useFmsStore } from '@/store/fms'

const props = withDefaults(defineProps<{
  modelValue?: number
  options?: { label: string, value: number }[] // 外部科目选项；传入后（含空数组）不再自行查询，也不触发 change
  label?: string // 字段标题
  allOption?: boolean // 是否展示「全部」项
  allLabel?: string // 「全部」项文案
}>(), {
  modelValue: undefined,
  options: undefined,
  label: '科目',
  allOption: true,
  allLabel: '全部科目',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: FmsSubjectRespVO | undefined] // 选中项变化，供父级拼接搜索文案
}>()

const fmsStore = useFmsStore()
const pickerRef = ref<YdSearchPickerExpose>()
const subjects = ref<FmsSubjectRespVO[]>([]) // 科目选项来源

const columns = computed(() => props.options ?? buildFmsSubjectOptions(subjects.value, true)) // 科目选项：优先外部选项，否则编码 + 名称平铺，按编码排序

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  if (!props.options) {
    emit('change', subjects.value.find(item => item.id === value))
  }
}

/** 格式化科目 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

watch(() => fmsStore.accountSet?.id, async () => {
  if (props.options) {
    return
  }
  const accountSetId = fmsStore.accountSet?.id
  subjects.value = accountSetId ? await getSimpleSubjectList(accountSetId) : []
}, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="columns"
    :all-option="allOption"
    :all-label="allLabel"
    placeholder="请选择科目"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
