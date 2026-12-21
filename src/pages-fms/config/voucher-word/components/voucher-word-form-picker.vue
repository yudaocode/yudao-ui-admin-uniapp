<script lang="ts" setup>
import type { FmsVoucherWordRespVO } from '@/api/fms/config/voucher-word'
import type { YdFormPickerExpose } from '@/components/yudao-ui'

import { getSimpleVoucherWordList } from '@/api/fms/config/voucher-word'
import { buildFmsVoucherWordOptions } from '@/pages-fms/utils'
import { useFmsStore } from '@/store/fms'

const props = withDefaults(defineProps<{
  modelValue?: number
  labelWidth?: string
  prop?: string
  disabled?: boolean
}>(), {
  labelWidth: '220rpx',
  prop: '',
  disabled: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'confirm': [value: any]
}>()

const fmsStore = useFmsStore()
const pickerRef = ref<YdFormPickerExpose>()
const voucherWords = ref<FmsVoucherWordRespVO[]>([]) // 凭证字选项来源

const columns = computed(() => buildFmsVoucherWordOptions(voucherWords.value)) // 凭证字选项

/** 更新选中值 */
function handleUpdate(value: any) {
  emit('update:modelValue', value)
}

/** 格式化凭证字编号 */
function format(value?: number | null) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) ?? ''
}

watch(() => fmsStore.accountSet?.id, async () => {
  const accountSetId = fmsStore.accountSet?.id
  voucherWords.value = accountSetId ? await getSimpleVoucherWordList(accountSetId) : []
}, { immediate: true })

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-form-picker
    ref="pickerRef"
    :model-value="modelValue"
    label="凭证字"
    :label-width="labelWidth"
    :prop="prop"
    :columns="columns"
    placeholder="请选择凭证字"
    :disabled="disabled"
    @update:model-value="handleUpdate"
    @confirm="emit('confirm', $event)"
  />
</template>
