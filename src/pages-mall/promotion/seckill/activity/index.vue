<!-- 秒杀活动列表页 -->
<script lang="ts" setup>
import type { SeckillActivityPageReqVO, SeckillActivityRespVO } from '@/api/mall/promotion/seckill'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getSeckillActivityPage } from '@/api/mall/promotion/seckill'
import { useAccess } from '@/hooks/useAccess'
import { formatDisplayMoney } from '@/utils/format'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<SeckillActivityRespVO[]>([])
const pagingRef = ref<ZPagingRef<SeckillActivityRespVO>>()
const queryParams = ref<SeckillActivityPageReqVO>({})

/** 秒杀价：取商品中最低秒杀价（活动级 seckillPrice 列表接口不返回） */
function seckillPriceText(item: SeckillActivityRespVO) {
  const prices = (item.products || []).map(product => product.seckillPrice).filter((price): price is number => price != null)
  return prices.length ? formatDisplayMoney(Math.min(...prices)) : '-'
}

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSeckillActivityPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: SeckillActivityPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增秒杀活动 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/promotion/seckill/activity/form/index' })
}

/** 查看秒杀活动详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/promotion/seckill/activity/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-seckill-activity:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-seckill-activity:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="秒杀活动"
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
      empty-view-text="暂无秒杀活动"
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
              {{ item.name || `活动 #${item.id}` }}
            </view>
            <view class="flex shrink-0 items-center gap-12rpx">
              <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              <text class="text-26rpx text-[#fa8c16]">{{ seckillPriceText(item) }}</text>
            </view>
          </view>
          <view class="text-26rpx text-[#666]">
            <text class="text-[#999]">开始时间：</text>{{ formatDateTime(item.startTime) || '-' }}
          </view>
          <view class="mt-4rpx text-26rpx text-[#666]">
            <text class="text-[#999]">结束时间：</text>{{ formatDateTime(item.endTime) || '-' }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['promotion:seckill-activity:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
