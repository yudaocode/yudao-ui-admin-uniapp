<!-- 优惠券列表页 -->
<script lang="ts" setup>
import type { CouponPageItemRespVO, CouponPageReqVO } from '@/api/mall/promotion/coupon/coupon'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getCouponPage } from '@/api/mall/promotion/coupon/coupon'
import { getIntDictOptions } from '@/hooks/useDict'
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

const list = ref<CouponPageItemRespVO[]>([])
const pagingRef = ref<ZPagingRef<CouponPageItemRespVO>>()
const queryParams = ref<CouponPageReqVO>({}) // 查询参数（昵称 + 领取时间）
const statusOptions = getIntDictOptions(DICT_TYPE.PROMOTION_COUPON_STATUS)
const statusTabIndex = ref(0) // 状态筛选 tab 下标（0 全部，其余对应 statusOptions）

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getCouponPage({
      ...queryParams.value,
      status: statusTabIndex.value === 0 ? undefined : statusOptions[statusTabIndex.value - 1]?.value,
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
function handleQuery(data?: CouponPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看优惠券详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/promotion/coupon/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-coupon:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-coupon:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="优惠券"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 状态筛选 -->
    <view class="bg-white">
      <wd-tabs v-model="statusTabIndex" @change="handleRefresh">
        <wd-tab title="全部" />
        <wd-tab
          v-for="dict in statusOptions"
          :key="dict.value"
          :title="dict.label"
        />
      </wd-tabs>
    </view>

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
      empty-view-text="暂无优惠券"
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
              {{ item.name || `优惠券 #${item.id}` }}
            </view>
            <dict-tag v-if="item.status != null" :type="DICT_TYPE.PROMOTION_COUPON_STATUS" :value="item.status" />
          </view>

          <view class="mb-12rpx flex items-center justify-between text-26rpx text-[#666]">
            <text>门槛：{{ formatDisplayMoney(item.usePrice) }}</text>
            <text>优惠：{{ formatDisplayMoney(item.discountPrice) }}</text>
          </view>
          <view class="flex items-center text-26rpx text-[#666]">
            <text class="mr-8rpx shrink-0 text-[#999]">用户编号：</text>
            <text>{{ item.userId ?? '-' }}</text>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
