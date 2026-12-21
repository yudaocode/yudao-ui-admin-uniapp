<!-- 公众号账号选择器：单元格入口 + 弹层选择当前操作的公众号，供 mp 各页顶部切换账号 -->
<script lang="ts" setup>
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { MpAccountSimpleRespVO } from '@/api/mp/account'

import { computed, onMounted, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { parseId } from '@/utils/id'
import { getSimpleAccountList } from '@/api/mp/account'

const props = withDefaults(defineProps<{
  modelValue?: number // 公众号账号编号
  label?: string
  placeholder?: string
  autoSelect?: boolean // 首次加载且无值时自动选中第一个公众号
}>(), {
  label: '公众号',
  placeholder: '请选择公众号',
  autoSelect: false,
})

const emit = defineEmits<{
  'update:modelValue': [value: number]
  'change': [id: number, name: string]
}>()

const toast = useToast()
const accountList = ref<MpAccountSimpleRespVO[]>([])
const selectedId = ref<number | string>('')
const pickerRef = ref<SelectPickerInstance>()

const selectedLabel = computed(() => {
  const id = parseId(selectedId.value)
  return accountList.value.find(item => item.id === id)?.name || ''
})

watch(
  () => props.modelValue,
  (val) => {
    selectedId.value = val || ''
  },
  { immediate: true },
)

/** 加载公众号列表 */
async function loadAccountList() {
  try {
    accountList.value = await getSimpleAccountList()
  } catch {
    accountList.value = []
    return
  }
  if (accountList.value.length === 0) {
    toast.show('请先配置公众号账号')
    return
  }
  if (props.autoSelect && !selectedId.value) {
    const first = accountList.value[0]
    selectedId.value = first.id
    emit('update:modelValue', first.id)
    emit('change', first.id, first.name)
  }
}

/** 确认选择 */
function handleConfirm({ value }: { value: number | string }) {
  const id = parseId(value) as number
  const account = accountList.value.find(item => item.id === id)
  selectedId.value = id
  emit('update:modelValue', id)
  emit('change', id, account?.name || '')
}

/** 打开公众号选择器 */
function handleOpen() {
  pickerRef.value?.open()
}

/** 格式化公众号账号 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return currentValue == null ? '' : accountList.value.find(item => item.id === currentValue)?.name || ''
}

/** 初始化 */
onMounted(loadAccountList)

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <wd-cell
    :title="label"
    is-link
    :value="selectedLabel || placeholder"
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
