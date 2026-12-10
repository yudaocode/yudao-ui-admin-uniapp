<script lang="ts" setup>
import type { TradeOrderPageItemRespVO, TradeOrderPageReqVO } from '@/api/mall/trade/order'

import { ref, watch } from 'vue'

import { getOrderPage } from '@/api/mall/trade/order'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import OrderSearchForm from './order-search-form.vue'

const props = defineProps<{
  userId?: number | any
}>()

const list = ref<TradeOrderPageItemRespVO[]>([])
const pagingRef = ref<ZPagingRef<TradeOrderPageItemRespVO>>()
const queryParams = ref<TradeOrderPageReqVO>({})

/** 金额分转元展示 */
function formatAmount(value?: number | string) {
  return `￥${(Number(value || 0) / 100).toFixed(2)}`
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (!props.userId) {
    pagingRef.value?.complete([])
    return
  }
  try {
    const data = await getOrderPage({
      ...queryParams.value,
      userId: props.userId,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: TradeOrderPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看订单详情 */
function handleDetail(item: TradeOrderPageItemRespVO) {
  if (!item.id) {
    return
  }
  uni.navigateTo({
    url: `/pages-mall/trade/order/detail/index?id=${item.id}`,
  })
}

/** 监听会员变化，重新加载列表 */
watch(
  () => props.userId,
  () => handleRefresh(),
)
</script>

<template>
  <view class="min-h-0 flex flex-1 flex-col">
    <!-- 搜索组件 -->
    <OrderSearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 订单记录列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无订单记录"
      @query="queryList"
    >
      <view class="p-24rpx pb-160rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-20rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
              {{ item.no || `订单 ${item.id}` }}
            </view>
            <dict-tag :type="DICT_TYPE.TRADE_ORDER_STATUS" :value="item.status" />
          </view>
          <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">支付金额：</text>
            <text>{{ formatAmount(item.payPrice) }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">商品数量：</text>
            <text>{{ item.productCount ?? '-' }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx text-[#999]">配送方式：</text>
            <dict-tag :type="DICT_TYPE.TRADE_DELIVERY_TYPE" :value="item.deliveryType" />
          </view>
          <view v-if="item.items?.length" class="mb-12rpx text-26rpx text-[#666]">
            {{ item.items.map(goods => goods.spuName).filter(Boolean).join('、') }}
          </view>
          <view class="text-24rpx text-[#999]">
            {{ formatDateTime(item.createTime) || '-' }}
          </view>
          <view class="mt-16rpx text-right text-24rpx text-[#1890ff]">
            查看详情
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
