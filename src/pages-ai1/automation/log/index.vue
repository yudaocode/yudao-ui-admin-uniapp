<!-- 定时任务执行日志页 -->
<script lang="ts" setup>
import type { AiAutomationLogPageReqVO, AiAutomationLogRespVO } from '@/api/ai1/automation'

import { computed, ref } from 'vue'

import { getAutomationLogPage } from '@/api/ai1/automation'
import { getDictLabel } from '@/hooks/useDict'
import { AI_LIST_LOADING_MORE, formatAutomationLogSummary } from '@/pages-ai1/utils'
import { getTopPopupModalStyle, getTopPopupStyle, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'
import { parseId } from '@/utils/id'

const props = defineProps<{
  automationId?: string // 定时任务编号
  name?: string // 定时任务名称
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const title = computed(() => props.name ? `执行日志：${props.name}` : '执行日志')
const list = ref<AiAutomationLogRespVO[]>([])
const queryParams = ref<Omit<AiAutomationLogPageReqVO, 'automationId'>>({})
const pagingRef = ref<ZPagingRef<AiAutomationLogRespVO>>()
const searchVisible = ref(false) // 筛选弹窗
const searchForm = ref<Omit<AiAutomationLogPageReqVO, 'automationId'>>({}) // 筛选弹窗中编辑的条件
const searchPlaceholder = computed(() => {
  const conditions: string[] = []
  if (queryParams.value.status !== undefined) {
    conditions.push(`状态:${getDictLabel(DICT_TYPE.AI_AUTOMATION_LOG_STATUS, queryParams.value.status)}`)
  }
  if (queryParams.value.triggerMode !== undefined) {
    conditions.push(`触发:${getDictLabel(DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE, queryParams.value.triggerMode)}`)
  }
  return conditions.length > 0 ? conditions.join(' | ') : '筛选执行日志'
})
const summaryLog = ref<AiAutomationLogRespVO>() // 查看完整结果摘要的日志

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/automation/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  const automationId = parseId(props.automationId)
  if (!automationId) {
    pagingRef.value?.complete(false)
    return
  }
  try {
    const data = await getAutomationLogPage({
      ...queryParams.value,
      automationId,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 打开筛选弹窗 */
function openSearch() {
  searchForm.value = { ...queryParams.value }
  searchVisible.value = true
}

/** 搜索 */
function handleQuery() {
  searchVisible.value = false
  queryParams.value = { ...searchForm.value }
  pagingRef.value?.reload()
}

/** 重置 */
function handleReset() {
  searchForm.value = {}
  handleQuery()
}

/** 查看对话：打开该会话 */
function handleSession(sessionId: number) {
  uni.navigateTo({ url: `/pages-ai1/session/index?id=${sessionId}` })
}

/** 查看运行：打开工作流运行详情页 */
function handleWorkflowRun(runId: number) {
  uni.navigateTo({ url: `/pages-ai1/workflow/run/detail/index?id=${runId}` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 筛选 -->
    <view @click="openSearch">
      <wd-search :placeholder="searchPlaceholder" hide-cancel disabled />
    </view>

    <!-- 日志列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无执行日志"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-12rpx flex items-center justify-between gap-16rpx">
            <view class="flex flex-wrap items-center gap-12rpx">
              <text class="text-28rpx text-[#333] font-semibold">#{{ item.id }}</text>
              <dict-tag :type="DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE" :value="item.triggerMode" />
            </view>
            <dict-tag :type="DICT_TYPE.AI_AUTOMATION_LOG_STATUS" :value="item.status" />
          </view>
          <view class="text-24rpx text-[#666]">
            开始时间：{{ formatDateTime(item.startTime) }}
          </view>
          <view class="mt-8rpx text-24rpx text-[#666]">
            执行时长：{{ formatMsDuration(item.durationMs) }}
          </view>
          <view
            v-if="formatAutomationLogSummary(item)"
            class="line-clamp-3 mt-8rpx whitespace-pre-wrap break-all text-24rpx text-[#999]"
            @click="summaryLog = item"
          >
            {{ formatAutomationLogSummary(item) }}
          </view>
          <!-- 操作：查看对话、查看运行 -->
          <view
            v-if="item.refSessionId || item.refWorkflowRunId"
            class="mt-16rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button v-if="item.refSessionId" size="small" variant="plain" @click="handleSession(item.refSessionId)">
              查看对话
            </wd-button>
            <wd-button v-else-if="item.refWorkflowRunId" size="small" variant="plain" @click="handleWorkflowRun(item.refWorkflowRunId)">
              查看运行
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 筛选弹窗 -->
    <wd-popup
      v-model="searchVisible"
      position="top"
      :custom-style="getTopPopupStyle()"
      :modal-style="getTopPopupModalStyle()"
      @close="searchVisible = false"
    >
      <view class="yd-search-form-container">
        <yd-search-picker v-model="searchForm.status" label="执行状态" :dict-type="DICT_TYPE.AI_AUTOMATION_LOG_STATUS" all-option />
        <yd-search-picker v-model="searchForm.triggerMode" label="触发方式" :dict-type="DICT_TYPE.AI_AUTOMATION_TRIGGER_MODE" all-option />
        <view class="yd-search-form-actions">
          <wd-button class="flex-1" variant="plain" @click="handleReset">
            重置
          </wd-button>
          <wd-button class="flex-1" type="primary" @click="handleQuery">
            搜索
          </wd-button>
        </view>
      </view>
    </wd-popup>

    <!-- 结果摘要 -->
    <wd-popup
      :model-value="!!summaryLog"
      position="bottom"
      root-portal
      custom-style="border-radius: 24rpx 24rpx 0 0;"
      @close="summaryLog = undefined"
    >
      <view class="bg-white px-28rpx pb-[calc(24rpx+env(safe-area-inset-bottom))] pt-24rpx">
        <view class="mb-16rpx flex items-center justify-between">
          <text class="text-31rpx text-[#333] font-semibold">结果摘要 #{{ summaryLog?.id }}</text>
          <wd-icon name="close" size="36rpx" color="#666" @click="summaryLog = undefined" />
        </view>
        <scroll-view scroll-y class="max-h-[60vh]">
          <view class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-42rpx">
            {{ summaryLog ? formatAutomationLogSummary(summaryLog) : '' }}
          </view>
        </scroll-view>
      </view>
    </wd-popup>
  </view>
</template>
