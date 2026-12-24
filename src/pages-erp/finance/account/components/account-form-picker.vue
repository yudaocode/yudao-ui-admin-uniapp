<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { ErpAccountRespVO } from '@/api/erp/finance/account'

import { computed, onMounted, ref, watch } from 'vue'

import { getSimpleAccountList } from '@/api/erp/finance/account'
import { parseId } from '@/utils/id'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  autoSelect?: boolean // 首次为空且未操作时自动选中默认账户
  disabled?: boolean
  label?: string
  labelWidth?: string
  modelValue?: number
  placeholder?: string
  prop?: string
}>(), {
  autoSelect: false,
  disabled: false,
  label: '结算账户',
  labelWidth: '220rpx',
  placeholder: '请选择结算账户',
  prop: '',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
  'confirm': [account: ErpAccountRespVO | undefined]
  'change': [account: ErpAccountRespVO | undefined]
}>()

const accountList = ref<(ErpAccountRespVO & { disabled: boolean })[]>([])
const selectedId = ref<number | string>('') // 当前选中账户编号
const pickerRef = ref<SelectPickerInstance>()
const selectedLabel = computed(() => format())
let autoSelectable = true // 有值、用户确认或已选中默认账户后不再自动选中

/** 打开选择器 */
function handleOpen() {
  if (props.disabled) {
    return
  }
  pickerRef.value?.open()
}

/** 加载结算账户选项 */
async function loadAccountList() {
  accountList.value = buildStatusOptions(await getSimpleAccountList())
  applyDefaultSelectedAccount()
}

/** 应用默认账户 */
function applyDefaultSelectedAccount() {
  if (!props.autoSelect || props.disabled || !autoSelectable || props.modelValue != null) {
    return
  }
  // 可用账户中只有唯一默认账户时才选中，多个默认账户留空
  const defaultAccounts = accountList.value.filter(item => item.defaultStatus && !item.disabled)
  const defaultAccount = defaultAccounts.length === 1 ? defaultAccounts[0] : undefined
  if (defaultAccount?.id) {
    autoSelectable = false
    selectedId.value = defaultAccount.id
    emit('update:modelValue', defaultAccount.id)
  }
}

/** 选择确认 */
function handleConfirm({ value }: { value?: number | string | null }) {
  autoSelectable = false
  const accountId = value ? parseId(value) : undefined
  const account = accountList.value.find(item => item.id === accountId)
  emit('update:modelValue', accountId)
  emit('confirm', account)
  emit('change', account)
}

/** 格式化结算账户 */
function format(value?: number | string) {
  const accountId = arguments.length > 0 ? parseId(value) : parseId(selectedId.value)
  return accountList.value.find(item => item.id === accountId)?.name || ''
}

watch(
  () => props.modelValue,
  (value) => {
    if (value != null) {
      autoSelectable = false
    }
    selectedId.value = value ?? ''
  },
  { immediate: true },
)

watch(
  () => props.autoSelect,
  () => {
    applyDefaultSelectedAccount()
  },
)

/** 初始化 */
onMounted(loadAccountList)

/** format 供父组件获取选项的显示文本 */
defineExpose({ format, loadAccountList })
</script>

<template>
  <wd-form-item
    :title="label"
    :title-width="labelWidth"
    :prop="prop || undefined"
    :disabled="disabled"
    is-link
    :value="selectedLabel"
    :placeholder="placeholder"
    @click="handleOpen"
  />

  <wd-select-picker
    ref="pickerRef"
    v-model="selectedId"
    :title="label"
    :columns="accountList"
    value-key="id"
    label-key="name"
    type="radio"
    filterable
    @confirm="handleConfirm"
  />
</template>
