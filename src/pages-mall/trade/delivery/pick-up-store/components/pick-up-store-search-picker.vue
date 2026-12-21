<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import type { DeliveryPickUpStoreSimpleRespVO } from '@/api/mall/trade/delivery/pick-up-store'

import { computed, onMounted, ref } from 'vue'

import { getSimpleDeliveryPickUpStoreList } from '@/api/mall/trade/delivery/pick-up-store'

const props = withDefaults(defineProps<{
  options?: DeliveryPickUpStoreSimpleRespVO[]
  allOption?: boolean
  modelValue?: number
  label?: string
  placeholder?: string
}>(), {
  options: undefined,
  allOption: true,
  label: '自提门店',
  placeholder: '请选择自提门店',
})

const emit = defineEmits<{
  'update:modelValue': [value?: number]
  'change': [item: DeliveryPickUpStoreSimpleRespVO | undefined]
}>()

const pickerRef = ref<YdSearchPickerExpose>()
const loadedOptions = ref<DeliveryPickUpStoreSimpleRespVO[]>([])
const options = computed(() => props.options ?? loadedOptions.value)

/** 更新自提门店 */
function handleUpdate(value?: number) {
  emit('update:modelValue', value)
  emit('change', options.value.find(item => item.id === value))
}

/** 格式化自提门店 */
function format(value?: number) {
  const currentValue = arguments.length > 0 ? value : props.modelValue
  return pickerRef.value?.format(currentValue) || (currentValue == null ? '' : String(currentValue))
}

/** 初始化 */
onMounted(async () => {
  if (props.options === undefined) {
    loadedOptions.value = await getSimpleDeliveryPickUpStoreList()
  }
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <yd-search-picker
    ref="pickerRef"
    :model-value="modelValue"
    :label="label"
    :columns="options"
    label-key="name"
    value-key="id"
    :placeholder="placeholder"
    :all-option="allOption"
    @update:model-value="handleUpdate"
  />
</template>
