<template>
  <!-- 汇总：12 张指标卡，手机端两列栅格排布 -->
  <view v-if="loading" class="mb-16rpx flex items-center gap-8rpx px-4rpx text-22rpx text-[#1677ff]">
    <wd-loading size="24rpx" />
    <text>{{ summary ? '汇总更新中...' : '汇总加载中...' }}</text>
  </view>
  <view
    v-else-if="error"
    class="mb-20rpx rounded-12rpx bg-[#fffbe6] px-24rpx py-18rpx text-24rpx text-[#d48806]"
    @click="reload"
  >
    汇总暂不可用，请点击稍后重试
  </view>
  <view class="grid grid-cols-2 mb-24rpx gap-16rpx transition-opacity" :class="{ 'opacity-60': loading && summary }">
    <view
      v-for="card in cards"
      :key="card.label"
      class="rounded-12rpx bg-white p-20rpx shadow-sm"
    >
      <view class="text-22rpx text-[#999]">
        {{ card.label }}
      </view>
      <view class="mt-8rpx truncate text-34rpx text-[#333] font-semibold">
        {{ loading && !summary ? '-' : card.value }}
      </view>
      <view class="line-clamp-2 mt-6rpx text-20rpx text-[#999] leading-30rpx">
        {{ card.tip }}
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiUsageReqVO, AiUsageSummaryRespVO } from '@/api/ai1/usage'
import { computed, ref } from 'vue'
import { getUsageSummary } from '@/api/ai1/usage'
import {
  formatUsageCacheCoverage,
  formatUsageCount,
  formatUsageDuration,
  formatUsageRate,
  formatUsageTokens,
} from '@/pages-ai1/utils/format'

const props = defineProps<{
  disabled?: boolean // 外层查询期间禁用独立重试
}>()

const loading = ref(false) // 加载状态
const error = ref(false) // 是否加载失败
const summary = ref<AiUsageSummaryRespVO>() // 汇总数据
let lastParams: AiUsageReqVO = {} // 最近一次查询条件
let inflight: Promise<void> | undefined // 当前进行中的汇总请求，用于串行等待避免并发

const cards = computed(() => { // 指标卡：使用规模、请求、Token 各 4 张
  const s = summary.value
  return [
    // 使用规模
    {
      label: '活跃 Agent',
      value: formatUsageCount(s?.activeAgentCount),
      tip: '产生对话请求的 Agent',
    },
    {
      label: '活跃用户',
      value: formatUsageCount(s?.activeUserCount),
      tip: '产生模型请求的用户',
    },
    {
      label: '会话数',
      value: formatUsageCount(s?.sessionCount),
      tip: '产生模型请求的会话',
    },
    {
      label: '消息数',
      value: formatUsageCount(s?.messageCount),
      tip: '用户 + 助手消息',
    },
    // 请求
    {
      label: '请求数',
      value: formatUsageCount(s?.requestCount),
      tip: `成功 ${formatUsageCount(s?.successCount)} · 失败 ${formatUsageCount(s?.failCount)} · 取消 ${formatUsageCount(s?.cancelCount)}`,
    },
    {
      label: '成功率',
      value: s?.requestCount ? formatUsageRate((s.successCount / s.requestCount) * 100) : '-',
      tip: `成功 ${formatUsageCount(s?.successCount)} ÷ 请求 ${formatUsageCount(s?.requestCount)}`,
    },
    {
      label: '成功平均响应',
      value: formatUsageDuration(s?.avgDuration),
      tip: '仅统计成功请求耗时',
    },
    {
      label: '用量未知',
      value: s ? `${formatUsageCount(s.unknownUsageCount)} 条` : '-',
      tip: '输入或输出 Token 缺失',
    },
    // Token
    {
      label: '输入 Token',
      value: formatUsageTokens(s?.inputTokens),
      tip: '已返回输入 Token 的请求求和',
    },
    {
      label: '输出 Token',
      value: formatUsageTokens(s?.outputTokens),
      tip: '已返回输出 Token 的请求求和',
    },
    {
      label: '总 Token',
      value: formatUsageTokens(s?.totalTokens),
      tip: `完整样本 ${formatUsageCount(s?.knownUsageCount)} 条`,
    },
    {
      label: '缓存命中率',
      value: formatUsageRate(s?.cacheHitRate),
      tip: formatUsageCacheCoverage(s) || '暂无覆盖样本',
    },
  ]
})

/** 加载汇总：串行单次执行，刷新期间保留旧值并展示更新提示 */
async function loadData(params: AiUsageReqVO) {
  if (inflight) {
    await inflight
  }
  lastParams = { ...params, beginTime: params.beginTime ? [...params.beginTime] : undefined }
  const task = (async () => {
    loading.value = true
    error.value = false
    try {
      summary.value = await getUsageSummary({ ...lastParams })
    } catch {
      error.value = true
      summary.value = undefined
    } finally {
      loading.value = false
    }
  })()
  inflight = task
  try {
    await task
  } finally {
    if (inflight === task) {
      inflight = undefined
    }
  }
}

/** 重试当前汇总请求 */
function reload() {
  if (loading.value || props.disabled) {
    return
  }
  loadData(lastParams)
}

defineExpose({ loadData, loading })
</script>
