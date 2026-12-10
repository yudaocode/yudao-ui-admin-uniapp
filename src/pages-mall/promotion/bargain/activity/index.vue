<!-- 砍价活动列表页 -->
<script lang="ts" setup>
import type { BargainActivityPageItemRespVO, BargainActivityPageReqVO } from '@/api/mall/promotion/bargain'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getBargainActivityPage } from '@/api/mall/promotion/bargain'
import { useAccess } from '@/hooks/useAccess'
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

const { hasAccessByCodes } = useAccess()
const list = ref<BargainActivityPageItemRespVO[]>([])
const pagingRef = ref<ZPagingRef<BargainActivityPageItemRespVO>>()
const queryParams = ref<BargainActivityPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getBargainActivityPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: BargainActivityPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增砍价活动 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/promotion/bargain/activity/form/index' })
}

/** 查看砍价活动详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/promotion/bargain/activity/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-bargain-activity:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-bargain-activity:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="砍价活动"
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
      empty-view-text="暂无砍价活动"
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
            <dict-tag v-if="item.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="flex items-center justify-between text-26rpx text-[#666]">
            <text>起始价：{{ formatDisplayMoney(item.bargainFirstPrice) }}</text>
            <text>底价：{{ formatDisplayMoney(item.bargainMinPrice) }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['promotion:bargain-activity:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
