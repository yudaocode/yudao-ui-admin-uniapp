<!-- 拼团活动列表页 -->
<script lang="ts" setup>
import type { CombinationActivityPageItemRespVO, CombinationActivityPageReqVO, CombinationProductRespVO } from '@/api/mall/promotion/combination'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getCombinationActivityPage } from '@/api/mall/promotion/combination'
import { useAccess } from '@/hooks/useAccess'
import { formatDisplayMoney } from '@/utils/number'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<CombinationActivityPageItemRespVO[]>([])
const pagingRef = ref<ZPagingRef<CombinationActivityPageItemRespVO>>()
const queryParams = ref<CombinationActivityPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getCombinationActivityPage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 格式化拼团价：取活动商品的最低拼团价 */
function formatCombinationPrice(products: CombinationProductRespVO[]) {
  if (!products?.length) {
    return ''
  }
  return formatDisplayMoney(Math.min(...products.map(item => item.combinationPrice)))
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: CombinationActivityPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增拼团活动 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/promotion/combination/activity/form/index' })
}

/** 查看拼团活动详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/promotion/combination/activity/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-combination-activity:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-combination-activity:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="拼团活动"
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
      empty-view-text="暂无拼团活动"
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
            <text class="shrink-0 text-26rpx text-[#fa8c16]">{{ formatCombinationPrice(item.products) }}</text>
          </view>
          <view class="flex items-center justify-between text-26rpx text-[#666]">
            <text>成团人数：{{ item.userSize }}</text>
            <text>{{ formatDateTime(item.startTime) }}</text>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['promotion:combination-activity:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
