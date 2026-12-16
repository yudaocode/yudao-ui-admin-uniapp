<!-- 请求日志列表页 -->
<script lang="ts" setup>
import type { AiRequestLogPageReqVO, AiRequestLogRespVO } from '@/api/ai1/request-log'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { nextTick, ref } from 'vue'

import { getRequestLogPage } from '@/api/ai1/request-log'
import { getDictLabel } from '@/hooks/useDict'
import { AI_LIST_LOADING_MORE, formatTokenCount } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import SearchForm from './modules/search-form.vue'
import Statistics from './modules/statistics.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

useToast() // 页面级提供 toast，搜索弹层的提示与全局 wd-toast 共用
const list = ref<AiRequestLogRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiRequestLogRespVO>>()
const queryParams = ref<AiRequestLogPageReqVO>({})
const querying = ref(false) // 查询中（防止筛选切换与分页并发）
const statisticsRef = ref<InstanceType<typeof Statistics>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (querying.value) {
    return
  }
  querying.value = true
  const params = { ...queryParams.value }
  try {
    const [pageResult] = await Promise.allSettled([
      getRequestLogPage({ ...params, pageNo, pageSize }),
      pageNo === 1 ? statisticsRef.value?.getStatistics(params) : Promise.resolve(),
    ])
    if (pageResult.status === 'fulfilled') {
      await pagingRef.value?.completeByTotal(pageResult.value.list, pageResult.value.total)
      await nextTick()
    } else {
      pagingRef.value?.complete(false)?.catch?.(() => {})
    }
  } finally {
    querying.value = false
  }
}

/** 搜索列表 */
function handleQuery(data?: AiRequestLogPageReqVO) {
  if (querying.value) {
    return
  }
  queryParams.value = { ...data }
  pagingRef.value?.reload()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看请求日志详情 */
function handleDetail(item: AiRequestLogRespVO) {
  uni.navigateTo({
    url: `/pages-ai1/request-log/detail/index?id=${item.id}`,
  })
}

/** 获取用户昵称：后端已拼接，用户不存在时显示编号 */
function getUserName(item: AiRequestLogRespVO) {
  return item.userNickname || (item.userId ? String(item.userId) : '')
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="请求日志"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm :disabled="querying" @search="handleQuery" @reset="handleReset" />

    <!-- 请求日志列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无请求日志"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <!-- 统计：后端按同一筛选条件统计全部匹配记录 -->
        <Statistics ref="statisticsRef" />

        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
          @click="handleDetail(item)"
        >
          <view class="mb-12rpx flex items-center justify-between gap-16rpx">
            <view class="min-w-0 flex flex-1 items-center gap-12rpx">
              <view class="shrink-0">
                <dict-tag :type="DICT_TYPE.AI_REQUEST_LOG_BIZ_TYPE" :value="item.bizType" />
              </view>
              <text class="min-w-0 flex-1 truncate text-28rpx text-[#333] font-semibold">{{ item.model }}</text>
            </view>
            <view class="shrink-0">
              <dict-tag :type="DICT_TYPE.AI_REQUEST_LOG_STATUS" :value="item.status" />
            </view>
          </view>
          <view class="truncate text-22rpx text-[#999]">
            {{ item.requestId }}
          </view>
          <view v-if="item.agentId != null || item.sessionId != null || item.bizId != null" class="mt-8rpx text-22rpx text-[#999]">
            <text v-if="item.bizId != null">业务 {{ item.bizId }}</text>
            <text v-if="item.agentId != null"> · Agent {{ item.agentId }}</text>
            <text v-if="item.sessionId != null"> · 会话 {{ item.sessionId }}</text>
          </view>
          <view class="mt-12rpx text-24rpx text-[#666]">
            输入 {{ formatTokenCount(item.inputTokens) }} / 输出 {{ formatTokenCount(item.outputTokens) }} / 合计 {{ formatTokenCount(item.totalTokens) }}
          </view>
          <view v-if="item.errorMessage" class="line-clamp-2 mt-8rpx text-24rpx text-[#f5222d]">
            {{ item.errorMessage }}
          </view>
          <view class="mt-12rpx flex items-center justify-between text-22rpx text-[#999]">
            <text>{{ getUserName(item) }}<text v-if="item.platform"> / {{ getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) || item.platform }}</text></text>
            <text>{{ formatDateTime(item.beginTime) }}<text v-if="item.duration != null"> · {{ item.duration }}ms</text></text>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
