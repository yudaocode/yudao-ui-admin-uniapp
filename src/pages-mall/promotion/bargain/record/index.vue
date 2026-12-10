<!-- 砍价记录列表页 -->
<script lang="ts" setup>
import type { BargainRecordPageItemRespVO, BargainRecordPageReqVO } from '@/api/mall/promotion/bargain'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getBargainRecordPage } from '@/api/mall/promotion/bargain'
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
const list = ref<BargainRecordPageItemRespVO[]>([])
const pagingRef = ref<ZPagingRef<BargainRecordPageItemRespVO>>()
const queryParams = ref<BargainRecordPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查看砍价助力 */
function handleHelp(item: BargainRecordPageItemRespVO) {
  uni.navigateTo({ url: `/pages-mall/promotion/bargain/help/index?recordId=${item.id}` })
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getBargainRecordPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: BargainRecordPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-bargain-record:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-bargain-record:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="砍价记录"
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
      empty-view-text="暂无砍价记录"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-12rpx flex items-center justify-between gap-16rpx">
            <text class="text-30rpx text-[#333] font-semibold">砍价记录 #{{ item.id }}</text>
            <dict-tag v-if="item.status != null" :type="DICT_TYPE.PROMOTION_BARGAIN_RECORD_STATUS" :value="item.status" />
          </view>
          <view class="mb-8rpx flex items-center justify-between text-26rpx text-[#666]">
            <text>用户：{{ item.userId ?? '-' }}</text>
            <text>商品：{{ item.spuId ?? '-' }}</text>
          </view>
          <view class="flex items-center justify-between text-26rpx text-[#666]">
            <text>起始价：{{ formatDisplayMoney(item.bargainFirstPrice) }}</text>
            <text>已砍至：{{ formatDisplayMoney(item.bargainPrice) }}</text>
          </view>
          <view class="mt-8rpx text-24rpx text-[#999]">
            结束时间：{{ formatDateTime(item.endTime) || '-' }}
          </view>
          <view v-if="hasAccessByCodes(['promotion:bargain-help:query'])" class="mt-12rpx flex justify-end">
            <wd-button size="small" type="primary" variant="plain" @click="handleHelp(item)">
              查看助力
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
