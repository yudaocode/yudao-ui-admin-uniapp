<script lang="ts" setup>
import type { DeliveryExpressSimpleRespVO } from '@/api/mall/trade/delivery/express'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleDeliveryExpressList } from '@/api/mall/trade/delivery/express'
import { buildStatusOptions } from '@/utils/format'

const props = withDefaults(defineProps<{
  modelValue?: number
  placeholder?: string
}>(), {
  placeholder: '请选择快递公司',
})

const emit = defineEmits<{
  'update:modelValue': [value: number | undefined]
}>()

const toast = useToast()
const visible = ref(false) // 选择弹层显示状态
const list = ref<DeliveryExpressSimpleRespVO[]>([]) // 全部快递公司，含已停用
const columns = computed(() => buildStatusOptions(list.value)) // 停用项置底且不可选

/** 选择快递公司：停用的不可选 */
function handleConfirm(id: number) {
  const express = columns.value.find(item => item.id === id)
  if (!express || express.disabled) {
    toast.warning('请选择启用的快递公司')
    return
  }
  emit('update:modelValue', id)
}

/** 格式化快递公司编号 */
function format(value?: number) {
  const id = arguments.length > 0 ? value : props.modelValue
  return list.value.find(item => item.id === id)?.name || ''
}

/** 初始化 */
onMounted(async () => {
  list.value = await getSimpleDeliveryExpressList()
})

/** 供父组件获取选项的显示文本 */
defineExpose({ format })
</script>

<template>
  <!-- 快递公司选择器 -->
  <view @click="visible = true">
    <wd-input :model-value="format()" readonly :placeholder="placeholder" />
  </view>
  <wd-picker
    v-model:visible="visible"
    :model-value="modelValue"
    :columns="columns"
    label-key="name"
    value-key="id"
    root-portal
    @confirm="({ value }) => handleConfirm(Number(value[0]))"
  />
</template>
