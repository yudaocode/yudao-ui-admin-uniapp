<!-- 佣金提现列表页 -->
<script lang="ts" setup>
import type { BrokerageWithdrawPageReqVO, BrokerageWithdrawRespVO } from '@/api/mall/trade/brokerage/withdraw'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getBrokerageWithdrawPage } from '@/api/mall/trade/brokerage/withdraw'
import { formatDisplayMoney } from '@/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<BrokerageWithdrawRespVO[]>([])
const pagingRef = ref<ZPagingRef<BrokerageWithdrawRespVO>>()
const queryParams = ref<BrokerageWithdrawPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getBrokerageWithdrawPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: BrokerageWithdrawPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看佣金提现详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/trade/brokerage/withdraw/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:brokerage-withdraw:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:brokerage-withdraw:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="佣金提现"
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
      empty-view-text="暂无佣金提现"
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
            <view class="min-w-0 flex-1 truncate text-32rpx text-[#333] font-semibold">
              {{ item.userNickname || `提现 #${item.id}` }}
            </view>
            <dict-tag v-if="item.status != null" :type="DICT_TYPE.BROKERAGE_WITHDRAW_STATUS" :value="item.status" />
          </view>

          <view class="mb-12rpx text-34rpx text-[#fa8c16] font-semibold">
            {{ formatDisplayMoney(item.price) }}
          </view>
          <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">提现类型：</text>
            <dict-tag v-if="item.type != null" :type="DICT_TYPE.BROKERAGE_WITHDRAW_TYPE" :value="item.type" />
            <text v-else>-</text>
          </view>
          <view class="flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">手续费：</text>
            <text>{{ formatDisplayMoney(item.feePrice) }}</text>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
