<template>
  <view @click="visible = true">
    <wd-search :placeholder="placeholder" hide-cancel disabled />
  </view>
  <wd-popup
    v-model="visible"
    position="top"
    :custom-style="getTopPopupStyle()"
    :modal-style="getTopPopupModalStyle()"
    @close="visible = false"
  >
    <view class="yd-search-form-container">
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          退货单号
        </view>
        <wd-input v-model="formData.no" placeholder="请输入退货单号" clearable />
      </view>
      <ProductSearchPicker ref="productPickerRef" v-model="formData.productId" />
      <yd-search-date-range v-model="formData.returnTime" label="退货时间" />
      <SupplierSearchPicker ref="supplierPickerRef" v-model="formData.supplierId" />
      <WarehouseSearchPicker ref="warehousePickerRef" v-model="formData.warehouseId" />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          关联订单
        </view>
        <wd-input v-model="formData.orderNo" placeholder="请输入关联订单" clearable />
      </view>
      <AccountSearchPicker ref="accountPickerRef" v-model="formData.accountId" />
      <UserSearchPicker ref="creatorPickerRef" v-model="formData.creator" label="创建人" />
      <yd-search-picker ref="refundStatusPickerRef" v-model="formData.refundStatus" label="退款状态" :columns="getProgressStatusColumns('退款')" all-option />
      <yd-search-picker ref="statusPickerRef" v-model="formData.status" label="审核状态" :dict-type="DICT_TYPE.ERP_AUDIT_STATUS" all-option />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          备注
        </view>
        <wd-input v-model="formData.remark" placeholder="请输入备注" clearable />
      </view>
      <view class="yd-search-form-actions">
        <wd-button class="flex-1" variant="plain" @click="handleReset">
          重置
        </wd-button>
        <wd-button class="flex-1" type="primary" @click="handleSearch">
          搜索
        </wd-button>
      </view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { YdSearchPickerExpose } from '@/components/yudao-ui'
import { computed, reactive, ref } from 'vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'
import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import AccountSearchPicker from '@/pages-erp/finance/account/components/account-search-picker.vue'
import ProductSearchPicker from '@/pages-erp/product/product/components/product-search-picker.vue'
import SupplierSearchPicker from '@/pages-erp/purchase/supplier/components/supplier-search-picker.vue'
import WarehouseSearchPicker from '@/pages-erp/stock/warehouse/components/warehouse-search-picker.vue'

const emit = defineEmits<{
  search: [data: Record<string, any>]
  reset: []
}>()
const visible = ref(false)
const productPickerRef = ref<InstanceType<typeof ProductSearchPicker>>() // 产品选择器
const supplierPickerRef = ref<InstanceType<typeof SupplierSearchPicker>>() // 供应商选择器
const warehousePickerRef = ref<InstanceType<typeof WarehouseSearchPicker>>() // 仓库选择器
const accountPickerRef = ref<InstanceType<typeof AccountSearchPicker>>() // 结算账户选择器
const creatorPickerRef = ref<InstanceType<typeof UserSearchPicker>>() // 创建人选择器
const refundStatusPickerRef = ref<YdSearchPickerExpose>() // 退款状态选择器
const statusPickerRef = ref<YdSearchPickerExpose>() // 审核状态选择器
const formData = reactive({
  no: undefined as string | undefined,
  productId: undefined as number | undefined,
  returnTime: [undefined, undefined] as [any, any],
  supplierId: undefined as number | undefined,
  warehouseId: undefined as number | undefined,
  orderNo: undefined as string | undefined,
  accountId: undefined as number | undefined,
  creator: undefined as number | undefined,
  refundStatus: undefined as number | undefined,
  status: undefined as number | undefined,
  remark: undefined as string | undefined,
})

/** 获取进度状态选项 */
function getProgressStatusColumns(label: string) {
  return [
    { label: `未${label}`, value: 0 },
    { label: `部分${label}`, value: 1 },
    { label: `全部${label}`, value: 2 },
  ]
}

/** 搜索条件 placeholder 拼接 */
const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.no) {
    conditions.push(`单号:${formData.no}`)
  }
  if (formData.productId) {
    conditions.push(`产品:${productPickerRef.value?.format(formData.productId) || formData.productId}`)
  }
  if (formData.returnTime[0] && formData.returnTime[1]) {
    conditions.push(`退货时间:${formatDate(formData.returnTime[0])}~${formatDate(formData.returnTime[1])}`)
  }
  if (formData.supplierId) {
    conditions.push(`供应商:${supplierPickerRef.value?.format(formData.supplierId) || formData.supplierId}`)
  }
  if (formData.warehouseId) {
    conditions.push(`仓库:${warehousePickerRef.value?.format(formData.warehouseId) || formData.warehouseId}`)
  }
  if (formData.orderNo) {
    conditions.push(`关联订单:${formData.orderNo}`)
  }
  if (formData.accountId) {
    conditions.push(`账户:${accountPickerRef.value?.format(formData.accountId) || formData.accountId}`)
  }
  if (formData.creator) {
    conditions.push(`创建人:${creatorPickerRef.value?.format(formData.creator) || formData.creator}`)
  }
  if (formData.refundStatus !== undefined) {
    conditions.push(`退款:${refundStatusPickerRef.value?.format(formData.refundStatus) || formData.refundStatus}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${statusPickerRef.value?.format(formData.status) || formData.status}`)
  }
  if (formData.remark) {
    conditions.push(`备注:${formData.remark}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索采购退货'
})

/** 搜索按钮操作 */
function handleSearch() {
  visible.value = false
  emit('search', {
    no: formData.no || undefined,
    productId: formData.productId,
    returnTime: formatDateRange(formData.returnTime),
    supplierId: formData.supplierId,
    warehouseId: formData.warehouseId,
    orderNo: formData.orderNo || undefined,
    accountId: formData.accountId,
    creator: formData.creator != null ? String(formData.creator) : undefined,
    refundStatus: formData.refundStatus,
    status: formData.status,
    remark: formData.remark || undefined,
  })
}

/** 重置按钮操作 */
function handleReset() {
  formData.no = undefined
  formData.productId = undefined
  formData.returnTime = [undefined, undefined]
  formData.supplierId = undefined
  formData.warehouseId = undefined
  formData.orderNo = undefined
  formData.accountId = undefined
  formData.creator = undefined
  formData.refundStatus = undefined
  formData.status = undefined
  formData.remark = undefined
  visible.value = false
  emit('reset')
}
</script>
