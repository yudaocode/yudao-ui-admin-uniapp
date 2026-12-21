<script lang="ts" setup>
import type { FmsSubjectRespVO } from '@/api/fms/config/subject'
import type { YdSearchPickerExpose } from '@/components/yudao-ui'

import { getSimpleSubjectList } from '@/api/fms/config/subject'
import { buildFmsSubjectOptions } from '@/pages-fms/utils'
import { useFmsStore } from '@/store/fms'

const props = defineProps<{
  modelValue?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: FmsSubjectRespVO | undefined] // 选中项变化，供父级拼接搜索文案
}>()

const fmsStore = useFmsStore()
const pickerRef = ref<YdSearchPickerExpose>()
const subjects = ref<FmsSubjectRespVO[]>([]) // 科目选项来源

const columns = computed(() => buildFmsSubjectOptions(subjects.value, true)) // 科目选项：编码 + 名称平铺，按编码排序

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  emit('change', subjects.value.find(item => item.id === value))
}

/** 格式化科目 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || ''
}

watch(() => fmsStore.accountSet?.id, async () => {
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
    label="科目"
    :columns="columns"
    all-option
    all-label="全部科目"
    placeholder="请选择科目"
    filterable
    @update:model-value="handleUpdate"
  />
</template>
