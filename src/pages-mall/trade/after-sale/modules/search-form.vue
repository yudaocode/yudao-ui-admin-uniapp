<script lang="ts" setup>
import type { AfterSalePageReqVO } from '@/api/mall/trade/after-sale'

import { computed, reactive, ref } from 'vue'

import { getDictLabel } from '@/hooks/useDict'
import { getTopPopupModalStyle, getTopPopupStyle } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDate, formatDateRange } from '@/utils/date'

const emit = defineEmits<{
  search: [data: AfterSalePageReqVO]
  reset: []
}>()

const visible = ref(false)
const formData = reactive({
  no: undefined as string | undefined,
  orderNo: undefined as string | undefined,
  spuName: undefined as string | undefined,
  status: undefined as number | undefined,
  way: undefined as number | undefined,
  type: undefined as number | undefined,
  createTime: [undefined, undefined] as [number | undefined, number | undefined],
})

const placeholder = computed(() => {
  const conditions: string[] = []
  if (formData.no) {
    conditions.push(`售后单号:${formData.no}`)
  }
  if (formData.orderNo) {
    conditions.push(`订单号:${formData.orderNo}`)
  }
  if (formData.spuName) {
    conditions.push(`商品:${formData.spuName}`)
  }
  if (formData.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.TRADE_AFTER_SALE_STATUS, formData.status)}`)
  }
  if (formData.way !== undefined) {
    conditions.push(`方式:${getDictLabel(DICT_TYPE.TRADE_AFTER_SALE_WAY, formData.way)}`)
  }
  if (formData.type !== undefined) {
    conditions.push(`类型:${getDictLabel(DICT_TYPE.TRADE_AFTER_SALE_TYPE, formData.type)}`)
  }
  if (formData.createTime?.[0] && formData.createTime?.[1]) {
    conditions.push(`时间:${formatDate(formData.createTime[0])}~${formatDate(formData.createTime[1])}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '搜索售后单'
})

/** 提交搜索条件 */
function handleSearch() {
  visible.value = false
  emit('search', {
    no: formData.no || undefined,
    orderNo: formData.orderNo || undefined,
    spuName: formData.spuName || undefined,
    status: formData.status,
    way: formData.way,
    type: formData.type,
    createTime: formatDateRange(formData.createTime),
  })
}

/** 重置搜索条件 */
function handleReset() {
  formData.no = undefined
  formData.orderNo = undefined
  formData.spuName = undefined
  formData.status = undefined
  formData.way = undefined
  formData.type = undefined
  formData.createTime = [undefined, undefined]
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
          售后单号
        </view>
        <wd-input v-model="formData.no" placeholder="请输入售后单号" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          订单号
        </view>
        <wd-input v-model="formData.orderNo" placeholder="请输入订单号" clearable />
      </view>
      <view class="yd-search-form-item">
        <view class="yd-search-form-label">
          商品名称
        </view>
        <wd-input v-model="formData.spuName" placeholder="请输入商品名称" clearable />
      </view>
      <yd-search-picker v-model="formData.status" label="售后状态" :dict-type="DICT_TYPE.TRADE_AFTER_SALE_STATUS" all-option />
      <yd-search-picker v-model="formData.way" label="售后方式" :dict-type="DICT_TYPE.TRADE_AFTER_SALE_WAY" all-option />
      <yd-search-picker v-model="formData.type" label="售后类型" :dict-type="DICT_TYPE.TRADE_AFTER_SALE_TYPE" all-option />
      <yd-search-date-range v-model="formData.createTime" label="申请时间" />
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
