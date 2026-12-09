<!-- API 访问日志列表页 -->
<script lang="ts" setup>
import type { ApiAccessLogPageReqVO, ApiAccessLogRespVO } from '@/api/infra/api-access-log'

import { ref } from 'vue'

import { getApiAccessLogPage } from '@/api/infra/api-access-log'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<ApiAccessLogRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<ApiAccessLogRespVO>>() // 分页组件引用
const queryParams = ref<ApiAccessLogPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getApiAccessLogPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ApiAccessLogPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看 API 访问日志详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/api-access-log/detail/index?id=${id}`,
  })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="API 访问日志"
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
      empty-view-text="暂无日志数据"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx overflow-hidden rounded-12rpx bg-white shadow-sm"
          @click="handleDetail(item.id)"
        >
          <view class="p-24rpx">
            <view class="mb-16rpx flex items-center justify-between gap-16rpx">
              <view class="min-w-0 flex-1 truncate text-28rpx text-[#333] font-semibold">
                {{ item.requestMethod }} {{ item.requestUrl }}
              </view>
              <view class="flex-shrink-0">
                <wd-tag v-if="item.resultCode === 0" type="success" variant="plain">
                  成功
                </wd-tag>
                <wd-tag v-else type="danger" variant="plain">
                  失败
                </wd-tag>
              </view>
            </view>
            <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">应用名：</text>
              <text>{{ item.applicationName }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">用户编号：</text>
              <text>{{ item.userId }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">执行时长：</text>
              <text>{{ item.duration }} ms</text>
            </view>
            <view v-if="item.operateName" class="mb-12rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">操作名：</text>
              <text class="line-clamp-1">{{ item.operateName }}</text>
            </view>
            <view class="flex items-center text-24rpx text-[#999]">
              <text>{{ formatDateTime(item.beginTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
