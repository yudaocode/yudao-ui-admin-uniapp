<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="用量分析"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm
      :agent-id="initialAgentId"
      :default-begin-time="defaultBeginTime"
      :disabled="queryBusy"
      @search="handleQuery"
      @reset="handleReset"
    />

    <!-- 汇总、趋势与分页明细 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      :auto="false"
      :hide-empty-view="true"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <!-- 汇总指标 -->
        <UsageSummaryCard ref="summaryRef" :disabled="detailLoading" />

        <!-- 趋势分析 -->
        <UsageTrendCard ref="trendRef" :disabled="detailLoading" />

        <!-- 明细列表 -->
        <view class="mb-16rpx rounded-12rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
            明细
          </view>
          <view
            class="flex flex-wrap gap-12rpx"
            :class="{ 'opacity-60 pointer-events-none': queryBusy }"
          >
            <view
              v-for="tab in DIMENSION_TABS"
              :key="tab.value"
              class="rounded-full px-24rpx py-10rpx text-24rpx"
              :class="dimension === tab.value ? 'bg-[#1677ff] text-white font-medium' : 'bg-[#f5f5f5] text-[#666]'"
              @click="handleDimensionChange(tab.value)"
            >
              {{ tab.label }}
            </view>
          </view>
        </view>

        <!-- 明细空态 / 错误提示 -->
        <view
          v-if="!detailLoading && list.length === 0"
          class="rounded-12rpx bg-white py-80rpx text-center text-26rpx text-[#999] shadow-sm"
        >
          {{ detailError ? '明细暂不可用，请稍后重试' : '范围内暂无记录，请调整筛选条件' }}
        </view>

        <!-- 明细卡片 -->
        <view
          v-for="(item, index) in list"
          :key="getDetailKey(item, index)"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="flex items-center justify-between gap-16rpx">
            <text class="min-w-0 flex-1 truncate text-30rpx text-[#333] font-semibold">
              {{ getDimensionTitle(item) }}
            </text>
            <text class="shrink-0 text-22rpx text-[#999]">
              {{ getDimensionBadge() }}
            </text>
          </view>

          <view class="grid grid-cols-4 mt-16rpx gap-12rpx rounded-10rpx bg-[#f7f8fa] px-16rpx py-14rpx text-center">
            <view>
              <view class="text-20rpx text-[#999]">
                会话
              </view>
              <view class="mt-4rpx text-26rpx text-[#333] font-medium">
                {{ formatUsageCount(item.sessionCount) }}
              </view>
            </view>
            <view>
              <view class="text-20rpx text-[#999]">
                消息
              </view>
              <view class="mt-4rpx text-26rpx text-[#333] font-medium">
                {{ formatUsageCount(item.messageCount) }}
              </view>
            </view>
            <view>
              <view class="text-20rpx text-[#999]">
                请求
              </view>
              <view class="mt-4rpx text-26rpx text-[#333] font-medium">
                {{ formatUsageCount(item.requestCount) }}
              </view>
            </view>
            <view>
              <view class="text-20rpx text-[#999]">
                失败
              </view>
              <view class="mt-4rpx text-26rpx font-medium" :class="item.failCount > 0 ? 'text-[#f5222d]' : 'text-[#333]'">
                {{ formatUsageCount(item.failCount) }}
              </view>
            </view>
          </view>

          <view class="mt-16rpx flex flex-wrap gap-x-24rpx gap-y-8rpx text-24rpx text-[#666]">
            <text>输入 Token：{{ formatUsageTokens(item.inputTokens) }}</text>
            <text>输出 Token：{{ formatUsageTokens(item.outputTokens) }}</text>
            <text>总 Token：{{ formatUsageTokens(item.totalTokens) }}</text>
          </view>

          <view class="mt-10rpx flex flex-wrap gap-x-24rpx gap-y-8rpx text-24rpx text-[#666]">
            <text>缓存命中率：{{ formatUsageRate(item.cacheHitRate) }}</text>
            <text>成功平均响应：{{ formatUsageDuration(item.avgDuration) }}</text>
          </view>

          <view v-if="formatUsageCacheCoverage(item)" class="mt-8rpx text-22rpx text-[#999]">
            {{ formatUsageCacheCoverage(item) }}
          </view>

          <view class="mt-10rpx text-22rpx text-[#999]">
            最近使用：{{ formatDateTime(item.lastUsedTime) || '-' }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>

<script lang="ts" setup>
import type { AiUsageDetailRespVO, AiUsageReqVO } from '@/api/ai1/usage'
import { computed, nextTick, onMounted, ref } from 'vue'
import { getUsagePage } from '@/api/ai1/usage'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'
import {
  formatUsageCacheCoverage,
  formatUsageCount,
  formatUsageDuration,
  formatUsageRate,
  formatUsageTokens,
} from '@/pages-ai1/utils/format'
import { navigateBackPlus } from '@/utils'
import { AiUsageDimensionEnum } from '@/utils/constants'
import { formatDateRange, formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'
import SearchForm from './modules/search-form.vue'
import UsageSummaryCard from './modules/usage-summary-card.vue'
import UsageTrendCard from './modules/usage-trend-card.vue'

const props = defineProps<{
  agentId?: string // 支持 ?agentId= 预选 Agent
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const DIMENSION_TABS = [ // 明细分组维度
  { label: '按用户', value: AiUsageDimensionEnum.USER },
  { label: '按 Agent', value: AiUsageDimensionEnum.AGENT },
  { label: '按模型', value: AiUsageDimensionEnum.MODEL },
  { label: '按日期', value: AiUsageDimensionEnum.DATE },
]

/** 计算默认近 7 天时间戳（含今天） */
function createDefaultBeginTime(): [number, number] {
  const end = new Date()
  end.setHours(23, 59, 59, 999)
  const start = new Date(end.getTime() - 3600 * 1000 * 24 * 6)
  start.setHours(0, 0, 0, 0)
  return [start.getTime(), end.getTime()]
}

const initialAgentId = parseId(props.agentId) || undefined // 路由预选的 Agent 编号
const defaultBeginTime = createDefaultBeginTime() // 默认近 7 天范围

const list = ref<AiUsageDetailRespVO[]>([]) // 明细列表
const pagingRef = ref<any>() // 分页组件引用
const summaryRef = ref<InstanceType<typeof UsageSummaryCard>>() // 汇总组件引用
const trendRef = ref<InstanceType<typeof UsageTrendCard>>() // 趋势组件引用
const dimension = ref<string>(AiUsageDimensionEnum.USER) // 当前选中的明细维度
const loadedDimension = ref<string>(AiUsageDimensionEnum.USER) // 当前列表数据对应的明细维度
const detailLoading = ref(false) // 明细加载状态
const detailError = ref(false) // 明细加载失败状态
const queryParams = ref<AiUsageReqVO>({
  beginTime: formatDateRange(defaultBeginTime),
  agentId: initialAgentId,
}) // 当前生效的查询条件
const queryBusy = computed(() => detailLoading.value || Boolean(summaryRef.value?.loading) || Boolean(trendRef.value?.loading)) // 汇总、趋势或明细任一加载中时禁止切换条件

let refreshOverviewOnFirstPage = true // 第 1 页查询是否同步刷新汇总与趋势（仅维度切换时跳过）

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 获取明细卡片唯一键 */
function getDetailKey(item: AiUsageDetailRespVO, index: number) {
  if (loadedDimension.value === AiUsageDimensionEnum.USER) {
    return `user-${item.userId ?? index}`
  }
  if (loadedDimension.value === AiUsageDimensionEnum.AGENT) {
    return `agent-${item.agentId ?? index}`
  }
  if (loadedDimension.value === AiUsageDimensionEnum.MODEL) {
    return `model-${item.modelId ?? index}`
  }
  return `date-${item.date ?? index}`
}

/** 获取当前维度主标题 */
function getDimensionTitle(item: AiUsageDetailRespVO) {
  if (loadedDimension.value === AiUsageDimensionEnum.USER) {
    return item.userNickname || `用户#${item.userId}`
  }
  if (loadedDimension.value === AiUsageDimensionEnum.AGENT) {
    return item.agentName || `Agent#${item.agentId}`
  }
  if (loadedDimension.value === AiUsageDimensionEnum.MODEL) {
    return item.modelName || `模型#${item.modelId}`
  }
  return item.date || '-'
}

/** 获取当前维度角标文案 */
function getDimensionBadge() {
  return DIMENSION_TABS.find(item => item.value === loadedDimension.value)?.label || ''
}

/** 查询明细分页：等同一轮明细、汇总与趋势全部结束后再解锁，防止错误路径提前释放锁 */
async function queryList(pageNo: number, pageSize: number) {
  if (detailLoading.value) {
    return
  }
  const params = {
    ...queryParams.value,
    beginTime: queryParams.value.beginTime ? [...queryParams.value.beginTime] : undefined,
  }
  const reqDimension = dimension.value
  const shouldLoadOverview = pageNo === 1 && refreshOverviewOnFirstPage
  refreshOverviewOnFirstPage = true
  detailLoading.value = true
  detailError.value = false
  try {
    const [pageResult] = await Promise.allSettled([
      getUsagePage({
        ...params,
        dimension: reqDimension,
        pageNo,
        pageSize,
      }),
      shouldLoadOverview
        ? Promise.allSettled([
            summaryRef.value?.loadData(params),
            trendRef.value?.loadData(params),
          ])
        : Promise.resolve(),
    ])
    if (pageResult.status === 'fulfilled') {
      loadedDimension.value = reqDimension
      await pagingRef.value?.completeByTotal(pageResult.value.list, pageResult.value.total)
      await nextTick()
    } else {
      detailError.value = true
      pagingRef.value?.complete(false)?.catch?.(() => {})
    }
  } finally {
    detailLoading.value = false
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: Record<string, any>) {
  if (queryBusy.value) {
    return
  }
  queryParams.value = {
    beginTime: data?.beginTime || formatDateRange(defaultBeginTime),
    agentId: data?.agentId,
    modelId: data?.modelId,
    userId: data?.userId,
  }
  refreshOverviewOnFirstPage = true
  pagingRef.value?.reload()
}

/** 重置按钮操作：回到默认近 7 天 */
function handleReset() {
  handleQuery({ beginTime: formatDateRange(defaultBeginTime) })
}

/** 切换明细维度：空闲时先清空旧维度数据并仅刷新明细第 1 页 */
function handleDimensionChange(next: string) {
  if (queryBusy.value || dimension.value === next) {
    return
  }
  dimension.value = next
  loadedDimension.value = next
  list.value = []
  refreshOverviewOnFirstPage = false
  pagingRef.value?.reload()
}

/** 初始化 */
onMounted(() => {
  pagingRef.value?.reload()
})
</script>
