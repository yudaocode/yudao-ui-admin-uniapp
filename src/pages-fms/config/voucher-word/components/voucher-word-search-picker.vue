<script lang="ts" setup>
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'

import { getSimpleVoucherWordList } from '@/api/fms/config/voucher-word'
import { buildFmsVoucherWordOptions } from '@/pages-fms/utils/format'
import { useFmsStore } from '@/store/fms'

defineProps<{
  modelValue?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'change': [item: FmsVoucherWordRespVO | undefined] // 选中项变化，供父级拼接搜索文案
}>()

const fmsStore = useFmsStore()
const voucherWords = ref<FmsVoucherWordRespVO[]>([]) // 凭证字选项来源

const columns = computed(() => buildFmsVoucherWordOptions(voucherWords.value)) // 凭证字选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
  emit('change', voucherWords.value.find(item => item.id === value))
}

/** 账套变化时刷新凭证字选项 */
watch(() => fmsStore.accountSet?.id, async () => {
  const accountSetId = fmsStore.accountSet?.id
  voucherWords.value = accountSetId ? await getSimpleVoucherWordList(accountSetId) : []
}, { immediate: true })
</script>

<template>
  <yd-search-picker
    :model-value="modelValue"
    label="凭证字"
    :columns="columns"
    all-option
    placeholder="请选择凭证字"
    @update:model-value="handleUpdate"
  />
</template>
