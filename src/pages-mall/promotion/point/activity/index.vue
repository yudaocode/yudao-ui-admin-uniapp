<!-- 积分商城活动列表页 -->
<script lang="ts" setup>
import type { PointActivityPageReqVO, PointActivityRespVO } from '@/api/mall/promotion/point'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getPointActivityPage } from '@/api/mall/promotion/point'
import { useAccess } from '@/hooks/useAccess'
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
const list = ref<PointActivityRespVO[]>([])
const pagingRef = ref<ZPagingRef<PointActivityRespVO>>()
const queryParams = ref<PointActivityPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getPointActivityPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: PointActivityPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 新增积分商城活动 */
function handleForm() {
  uni.navigateTo({ url: '/pages-mall/promotion/point/activity/form/index' })
}

/** 查看积分商城活动详情 */
function handleDetail(id: number) {
  uni.navigateTo({ url: `/pages-mall/promotion/point/activity/detail/index?id=${id}` })
}

/** 初始化 */
onMounted(() => {
  uni.$on('mall:promotion-point-activity:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('mall:promotion-point-activity:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="积分商城"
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
      empty-view-text="暂无积分商城活动"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="flex items-start gap-20rpx">
            <view v-if="item.picUrl" class="shrink-0">
              <wd-img :src="item.picUrl" width="112rpx" height="112rpx" radius="8rpx" mode="aspectFill" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="mb-12rpx flex items-center justify-between gap-16rpx">
                <text class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
                  {{ item.spuName || `商品 #${item.spuId}` }}
                </text>
                <dict-tag v-if="item.status != null" class="shrink-0" :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
              </view>
              <view class="flex items-center justify-between text-26rpx text-[#666]">
                <text>积分：{{ item.point ?? '-' }}</text>
                <text>库存：{{ item.stock ?? '-' }}</text>
              </view>
            </view>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="hasAccessByCodes(['promotion:point-activity:create'])"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
