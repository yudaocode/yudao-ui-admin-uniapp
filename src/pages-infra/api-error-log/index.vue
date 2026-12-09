<!-- API 错误日志列表页 -->
<script lang="ts" setup>
import type { ApiErrorLogPageReqVO, ApiErrorLogRespVO } from '@/api/infra/api-error-log'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getApiErrorLogPage } from '@/api/infra/api-error-log'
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

const list = ref<ApiErrorLogRespVO[]>([]) // 列表数据
const pagingRef = ref<ZPagingRef<ApiErrorLogRespVO>>() // 分页组件引用
const queryParams = ref<ApiErrorLogPageReqVO>({}) // 查询参数

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getApiErrorLogPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: ApiErrorLogPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看 API 错误日志详情 */
function handleDetail(id: number) {
  uni.navigateTo({
    url: `/pages-infra/api-error-log/detail/index?id=${id}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('infra:api-error-log:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('infra:api-error-log:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="API 错误日志"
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
            <view class="mb-16rpx flex items-center justify-between">
              <view class="line-clamp-1 mr-16rpx flex-1 text-28rpx text-[#333] font-semibold">
                {{ item.exceptionName }}
              </view>
              <dict-tag :type="DICT_TYPE.INFRA_API_ERROR_LOG_PROCESS_STATUS" :value="item.processStatus" />
            </view>
            <view class="mb-12rpx flex text-26rpx text-[#666]">
              <text class="mr-8rpx flex-shrink-0 text-[#999]">请求：</text>
              <text class="line-clamp-2 break-all">{{ item.requestMethod }} {{ item.requestUrl }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">应用名：</text>
              <text>{{ item.applicationName }}</text>
            </view>
            <view class="mb-12rpx flex items-center text-26rpx text-[#666]">
              <text class="mr-8rpx text-[#999]">用户编号：</text>
              <text>{{ item.userId }}</text>
            </view>
            <view class="flex items-center text-24rpx text-[#999]">
              <text>{{ formatDateTime(item.exceptionTime) }}</text>
            </view>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
