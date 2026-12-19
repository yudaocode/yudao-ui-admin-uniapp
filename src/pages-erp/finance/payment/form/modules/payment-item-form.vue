<script lang="ts" setup>
import { nextTick, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import PurchaseInPaymentPicker from '@/pages-erp/purchase/in/components/purchase-in-payment-picker.vue'
import PurchaseReturnRefundPicker from '@/pages-erp/purchase/return/components/purchase-return-refund-picker.vue'
import { ErpBizType } from '@/utils/constants'
import { compareId } from '@/utils/id'
import { fenToYuan, formatFenToYuan, formatYuan, isFiniteNumberValue, toNumber, toOptionalNumber, yuanToFen } from '@/utils/number'

const props = defineProps<{
  disabled?: boolean
  modelValue?: Record<string, any>[]
  supplierId?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: Record<string, any>[]]
}>()

const toast = useToast()
const items = ref<Record<string, any>[]>([]) // 付款明细
const purchaseInSelectorRef = ref<InstanceType<typeof PurchaseInPaymentPicker>>()
const purchaseReturnSelectorRef = ref<InstanceType<typeof PurchaseReturnRefundPicker>>()

/** 获取业务类型名称 */
function getBizTypeName(value?: number) {
  if (value === ErpBizType.PURCHASE_IN) {
    return '采购入库'
  }
  if (value === ErpBizType.PURCHASE_RETURN) {
    return '采购退货'
  }
  return ''
}

/** 打开采购入库选择器 */
function openPurchaseInPicker() {
  if (!props.supplierId) {
    toast.warning('请先选择供应商')
    return
  }
  purchaseInSelectorRef.value?.open(props.supplierId)
}

/** 打开采购退货选择器 */
function openPurchaseReturnPicker() {
  if (!props.supplierId) {
    toast.warning('请先选择供应商')
    return
  }
  purchaseReturnSelectorRef.value?.open(props.supplierId)
}

/** 判断单据是否已添加，业务类型和编号都相同才是同一单据 */
function hasItem(bizType: number, bizId: number | string) {
  return items.value.some(item => item.bizType === bizType && compareId(item.bizId, bizId) === 0)
}

/** 添加采购入库明细 */
function handleAddPurchaseIn(rows: Record<string, any>[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.PURCHASE_IN, row.id)) {
      toast.warning(`采购入库单 ${row.no} 已添加`)
      return
    }
    const paidPrice = toNumber(row.paymentPrice)
    items.value.push({
      bizId: row.id,
      bizType: ErpBizType.PURCHASE_IN,
      bizNo: row.no,
      totalPrice: toNumber(row.totalPrice),
      paidPrice,
      paymentPrice: fenToYuan(yuanToFen(row.totalPrice) - yuanToFen(paidPrice)),
    })
  })
}

/** 添加采购退货明细 */
function handleAddPurchaseReturn(rows: Record<string, any>[]) {
  rows.forEach((row) => {
    if (hasItem(ErpBizType.PURCHASE_RETURN, row.id)) {
      toast.warning(`采购退货单 ${row.no} 已添加`)
      return
    }
    const refundPrice = toNumber(row.refundPrice)
    items.value.push({
      bizId: row.id,
      bizType: ErpBizType.PURCHASE_RETURN,
      bizNo: row.no,
      totalPrice: -toNumber(row.totalPrice),
      paidPrice: -refundPrice,
      paymentPrice: fenToYuan(yuanToFen(refundPrice) - yuanToFen(row.totalPrice)),
    })
  })
}

/** 本次付款只输入负号这类不完整内容时按空处理 */
function handlePaymentPriceBlur(item: Record<string, any>, value: number | string) {
  if (!Number.isNaN(Number(value))) {
    return
  }
  nextTick(() => {
    item.paymentPrice = undefined
  })
}

/** 移除付款项 */
function handleRemove(index: number) {
  items.value.splice(index, 1)
}

/** 校验明细 */
function validate() {
  if (items.value.length === 0) {
    toast.warning('请至少添加一条付款明细')
    return false
  }
  const invalidIndex = items.value.findIndex(item => !isFiniteNumberValue(item.paymentPrice))
  if (invalidIndex >= 0) {
    toast.warning(`请完善付款明细 ${invalidIndex + 1}`)
    return false
  }
  for (let index = 0; index < items.value.length; index++) {
    const item = items.value[index]
    const paymentPrice = yuanToFen(item.paymentPrice)
    // 已保存付款项的已付金额是保存时的快照，只按应付金额限制，累计由后端校验
    const limitPrice = yuanToFen(item.totalPrice) - (item.id ? 0 : yuanToFen(item.paidPrice))
    if (item.bizType === ErpBizType.PURCHASE_RETURN) {
      if (paymentPrice > 0 || paymentPrice < limitPrice) {
        toast.warning(`付款明细 ${index + 1} 的本次付款应在 ${formatFenToYuan(limitPrice)} 到 0 之间`)
        return false
      }
    } else if (paymentPrice < 0 || paymentPrice > limitPrice) {
      toast.warning(`付款明细 ${index + 1} 的本次付款应在 0 到 ${formatFenToYuan(limitPrice)} 之间`)
      return false
    }
  }
  return true
}

watch(() => props.modelValue, (value) => {
  items.value = Array.isArray(value) ? value : []
}, { immediate: true })

watch(items, (value) => {
  emit('update:modelValue', value)
}, { deep: true })

defineExpose({ openPurchaseInPicker, openPurchaseReturnPicker, validate })
</script>

<template>
  <view class="w-full">
    <view v-if="!items.length" class="rounded-12rpx bg-white py-40rpx text-center text-26rpx text-[#999] shadow-sm">
      请选择采购入库或采购退货单
    </view>
    <view v-for="(item, index) in items" :key="index" class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm">
      <view class="mb-20rpx flex items-start justify-between gap-16rpx">
        <view class="min-w-0 flex-1">
          <text class="text-28rpx text-[#333] font-semibold">付款明细 {{ index + 1 }}</text>
          <text class="mt-8rpx block break-all text-24rpx text-[#666]">{{ item.bizNo }}</text>
        </view>
        <wd-button v-if="!disabled" size="small" type="danger" variant="plain" @click="handleRemove(index)">
          删除
        </wd-button>
      </view>
      <view class="mb-20rpx inline-flex rounded-8rpx bg-[#f5f7fa] px-16rpx py-8rpx text-24rpx text-[#666]">
        {{ getBizTypeName(item.bizType) }}
      </view>
      <view class="grid grid-cols-2 mb-20rpx gap-16rpx">
        <view class="rounded-8rpx bg-[#f8f8f8] p-16rpx">
          <text class="block text-24rpx text-[#999]">应付金额</text>
          <text class="mt-8rpx block text-28rpx text-[#333] font-semibold">{{ formatYuan(item.totalPrice) }}</text>
        </view>
        <view class="rounded-8rpx bg-[#f8f8f8] p-16rpx">
          <text class="block text-24rpx text-[#999]">已付金额</text>
          <text class="mt-8rpx block text-28rpx text-[#333] font-semibold">{{ formatYuan(item.paidPrice) }}</text>
        </view>
      </view>
      <view class="mb-20rpx flex items-center justify-between rounded-8rpx bg-[#f8f8f8] p-16rpx">
        <text class="text-26rpx text-[#666]">本次付款</text>
        <wd-input-number
          :model-value="item.paymentPrice ?? ''"
          allow-null
          :min="Number.MIN_SAFE_INTEGER"
          :precision="2"
          :disabled="disabled"
          @update:model-value="value => item.paymentPrice = toOptionalNumber(value)"
          @blur="({ value }) => handlePaymentPriceBlur(item, value)"
        />
      </view>
      <wd-input v-model="item.remark" label="备注" label-width="80rpx" placeholder="请输入备注" clearable :disabled="disabled" />
    </view>

    <PurchaseInPaymentPicker ref="purchaseInSelectorRef" @success="handleAddPurchaseIn" />
    <PurchaseReturnRefundPicker ref="purchaseReturnSelectorRef" @success="handleAddPurchaseReturn" />
  </view>
</template>
