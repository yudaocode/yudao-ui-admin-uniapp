<script lang="ts" setup>
import type { ErpFinancePaymentPageReqVO } from '@/api/erp/finance/payment'

import { computed, reactive, ref } from 'vue'

import UserSearchPicker from '@/components/system-select/user-search-picker.vue'
import { getDictLabel } from '@/hooks/useDict'
import AccountSearchPicker from '@/pages-erp/finance/account/components/account-search-picker.vue'
import SupplierSearchPicker from '@/pages-erp/purchase/supplier/components/supplier-search-picker.vue'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: ErpFinancePaymentPageReqVO]
  reset: []
}>()

const visible = ref(false)
const supplierPickerRef = ref<InstanceType<typeof SupplierSearchPicker>>()
const accountPickerRef = ref<InstanceType<typeof AccountSearchPicker>>()
const formData = reactive({
  no: undefined as string | undefined,
  paymentTime: [undefined, undefined] as [any, any],
  supplierId: undefined as number | undefined,
  creator: undefined as number | undefined,
  financeUserId: undefined as number | undefined,
  accountId: undefined as number | undefined,
  status: undefined as number | undefined,
  remark: undefined as string | undefined,
  bizNo: undefined as string | undefined,
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.no) {
    conditions.push(`单号:${formData.no}`)
  }
  if (formData.paymentTime[0] && formData.paymentTime[1]) {
    conditions.push(`付款时间:${formatDate(formData.paymentTime[0])}~${formatDate(formData.paymentTime[1])}`)
  }
  if (formData.supplierId) {
    conditions.push(`供应商:${supplierPickerRef.value?.format(formData.supplierId) || formData.supplierId}`)
  }
  if (formData.accountId) {
    conditions.push(`账户:${accountPickerRef.value?.format(formData.accountId) || formData.accountId}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.ERP_AUDIT_STATUS, formData.status)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索付款单'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    no: formData.no || undefined,
    paymentTime: formatDateRange(formData.paymentTime),
    supplierId: formData.supplierId,
    creator: formData.creator != null ? String(formData.creator) : undefined,
    financeUserId: formData.financeUserId != null ? String(formData.financeUserId) : undefined,
    accountId: formData.accountId,
    status: formData.status,
    remark: formData.remark || undefined,
    bizNo: formData.bizNo || undefined,
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.no = undefined
  formData.paymentTime = [undefined, undefined]
  formData.supplierId = undefined
  formData.creator = undefined
  formData.financeUserId = undefined
  formData.accountId = undefined
  formData.status = undefined
  formData.remark = undefined
  formData.bizNo = undefined
  visible.value = false
  emit('reset')
}
</script>

<template>
  <!-- 搜索框入口 -->
  <view @click="visible = true">
    <wd-search :placeholder="placeholder" hide-cancel disabled />
  </view>

  <!-- 搜索弹窗 -->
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
          付款单号
        </view>
        <wd-input v-model="formData.no" placeholder="请输入付款单号" clearable />
      </view>
      <yd-search-date-range v-model="formData.paymentTime" label="付款时间" />
      <SupplierSearchPicker ref="supplierPickerRef" v-model="formData.supplierId" />
      <UserSearchPicker v-model="formData.creator" label="创建人" />
      <UserSearchPicker v-model="formData.financeUserId" label="财务人员" />
      <AccountSearchPicker ref="accountPickerRef" v-model="formData.accountId" label="付款账户" placeholder="请选择付款账户" />
      <yd-search-picker v-model="formData.status" label="状态" :dict-type="DICT_TYPE.ERP_AUDIT_STATUS" all-option />
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          采购单号
        </view>
        <wd-input v-model="formData.bizNo" placeholder="请输入采购单号" clearable />
      </view>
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
