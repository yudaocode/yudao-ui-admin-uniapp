<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { FmsAuxiliaryItemRespVO } from '@/api/fms/config/auxiliary/item'

import { getSimpleAuxiliaryItemList } from '@/api/fms/config/auxiliary/item'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'

const props = defineProps<{
  accountSetId?: number
}>()

const emit = defineEmits<{
  confirm: [payload: { typeId: number, item: FmsAuxiliaryItemRespVO }]
}>()

const loading = ref(false)
const selectedId = ref<number | string>('') // 当前选中项目编号
const currentTypeId = ref<number>()
const currentTypeName = ref('')
const optionsCache = reactive(new Map<number, FmsAuxiliaryItemRespVO[]>()) // 各类别辅助核算项目缓存
const pickerRef = ref<SelectPickerInstance>()
const options = computed(() =>
  buildStatusOptions(currentTypeId.value ? optionsCache.get(currentTypeId.value) || [] : []).map(item => ({
    ...item,
    pickerLabel: `${item.code} ${item.name}`,
  })),
) // 当前类别的辅助核算项目选项

/** 加载辅助核算项目选项 */
async function loadOptions(typeId: number) {
  if (optionsCache.has(typeId) || !props.accountSetId) {
    return
  }
  loading.value = true
  try {
    optionsCache.set(typeId, await getSimpleAuxiliaryItemList(props.accountSetId, typeId))
  } finally {
    loading.value = false
  }
}

/** 打开选择器 */
async function open(typeId: number, typeName: string) {
  currentTypeId.value = typeId
  currentTypeName.value = typeName
  selectedId.value = ''
  await loadOptions(typeId)
  pickerRef.value?.open()
}

/** 选择确认 */
function handleConfirm({ value }: { value?: number | string | null }) {
  const itemId = value ? parseId(value) : undefined
  const item = options.value.find(option => option.id === itemId)
  if (!currentTypeId.value || !item) {
    return
  }
  emit('confirm', { typeId: currentTypeId.value, item })
}

watch(
  () => props.accountSetId,
  () => {
    optionsCache.clear()
  },
)

/** 供父组件打开选择器 */
defineExpose({ open })
</script>

<template>
  <wd-select-picker
    ref="pickerRef"
    v-model="selectedId"
    :title="currentTypeName || '选择辅助核算项目'"
    :columns="options"
    :loading="loading"
    value-key="id"
    label-key="pickerLabel"
    type="radio"
    filterable
    root-portal
    :scroll-into-view="false"
    @confirm="handleConfirm"
  />
</template>
