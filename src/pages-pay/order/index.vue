<!-- 支付订单列表页 -->
<script lang="ts" setup>
import type { PayOrderPageItemRespVO, PayOrderPageReqVO } from '@/api/pay/order'

import { ref } from 'vue'

import { getOrderPage } from '@/api/pay/order'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { formatDisplayMoney } from '@/utils/format'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<PayOrderPageItemRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<PayOrderPageItemRespVO>>() // 分页组件引用
const queryParams = ref<PayOrderPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getOrderPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: PayOrderPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看支付订单详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-pay/order/detail/index?id=${id}` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="支付订单"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无支付订单数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.subject || item.merchantOrderId || `支付订单 #${item.id}` }}
              </view>
              <view v-if="item.no" class="mt-6rpx truncate text-24rpx text-[#999]">
                支付单号：{{ item.no }}
              </view>
            </view>
            <dict-tag v-if="item.status != null" :type="DICT_TYPE.PAY_ORDER_STATUS" :value="item.status" />
          </view>

          <view class="mb-16rpx text-36rpx text-[#fa8c16] font-semibold">
            {{ formatDisplayMoney(item.price) }}
          </view>

          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">商户单号：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.merchantOrderId || '-' }}</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">支付渠道：</text>
            <dict-tag v-if="item.channelCode" :type="DICT_TYPE.PAY_CHANNEL_CODE" :value="item.channelCode" />
            <text v-else>-</text>
          </view>
          <view class="mb-12rpx flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">支付应用：</text>
            <text class="min-w-0 flex-1 truncate">{{ item.appName || '-' }}</text>
          </view>
          <view class="flex items-center text-28rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">支付时间：</text>
            <text>{{ formatDateTime(item.successTime) || '-' }}</text>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
