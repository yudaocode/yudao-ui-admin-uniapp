<script lang="ts" setup>
import type { AiUsageMyRespVO } from '@/api/ai1/usage'

import dayjs from 'dayjs'
import { computed, ref } from 'vue'

import { getUsageMy } from '@/api/ai1/usage'
import { useAccess } from '@/hooks/useAccess'
import { formatHomeAgentName, formatHomeDelta, formatHomeTokens } from '@/pages-ai1/utils'
import { AI_HOME_USAGE_DAYS } from '@/utils/constants'
import { formatDateOnly } from '@/utils/date'
import { formatRatioAsPercent } from '@/utils/number'

import { CHART_COLORS } from '../utils'

const SHARE_TOP_SIZE = 4 // Agent 消息占比单独展示的个数，其余合并为「其他」

const { hasAccessByCodes } = useAccess()
const usageDays = ref<number>(AI_HOME_USAGE_DAYS[0])
const usageLoading = ref(false)
const usageError = ref(false)
const usage = ref<AiUsageMyRespVO>()
const selectedTrendIndex = ref<number>() // 当前点击查看的趋势点下标

const trends = computed(() => usage.value?.trends || []) // 按日趋势列表

const trendEmpty = computed(() => {
  return !usage.value || trends.value.every(item => !item.messageCount)
})

const maxTrendMessages = computed(() => {
  return Math.max(0, ...trends.value.map(item => item.messageCount))
})

const activeTrendIndex = computed(() => {
  if (selectedTrendIndex.value !== undefined && trends.value[selectedTrendIndex.value]) {
    return selectedTrendIndex.value
  }
  for (let i = trends.value.length - 1; i >= 0; i--) {
    if (trends.value[i].messageCount > 0) {
      return i
    }
  }
  return Math.max(0, trends.value.length - 1)
}) // 当前高亮的趋势点下标，默认取最后一个有消息的日期或今天

const activeTrend = computed(() => trends.value[activeTrendIndex.value]) // 当前查看的趋势点

const usageMetrics = computed(() => {
  const data = usage.value
  const days = usageDays.value
  const agents = data?.agents || []
  return [
    {
      label: '会话数',
      value: (data?.sessionCount ?? 0).toLocaleString(),
      tip: `较前 ${days} 天`,
      delta: formatHomeDelta(data?.sessionCount ?? 0, data?.previousSessionCount ?? 0, false),
    },
    {
      label: '消息数',
      value: (data?.messageCount ?? 0).toLocaleString(),
      tip: `较前 ${days} 天`,
      delta: formatHomeDelta(data?.messageCount ?? 0, data?.previousMessageCount ?? 0, true),
    },
    {
      label: 'Token 合计',
      value: formatHomeTokens(data?.totalTokens),
      tip: `输入 ${formatHomeTokens(data?.inputTokens)} / 输出 ${formatHomeTokens(data?.outputTokens)}`,
    },
    {
      label: '使用 Agent',
      value: agents.length.toLocaleString(),
      unit: '个',
      tip: agents.length > 0 ? `最多：${formatHomeAgentName(agents[0].agentName)}` : '暂无使用记录',
    },
  ] as { label: string, value: string, unit?: string, tip: string, delta?: string }[]
})

const agentShares = computed(() => {
  const agents = usage.value?.agents || []
  const total = agents.reduce((sum, item) => sum + item.messageCount, 0)
  if (total <= 0) {
    return []
  }
  const top = agents.slice(0, SHARE_TOP_SIZE).map(item => ({
    key: String(item.agentId),
    name: formatHomeAgentName(item.agentName),
    messageCount: item.messageCount,
  }))
  const rest = agents.slice(SHARE_TOP_SIZE)
  if (rest.length > 0) {
    top.push({
      key: 'other',
      name: `其他 ${rest.length} 个`,
      messageCount: rest.reduce((sum, item) => sum + item.messageCount, 0),
    })
  }
  return top.map((item, index) => {
    const ratio = (item.messageCount / total) * 100
    return {
      ...item,
      color: CHART_COLORS[index],
      ratio,
      percent: `${formatRatioAsPercent(item.messageCount, total, 1)}%`,
    }
  })
}) // Agent 消息占比：前几个单独展示，其余合并为「其他」

const shareTotal = computed(() => {
  return agentShares.value.reduce((sum, item) => sum + item.messageCount, 0)
}) // 占比消息合计

/** 计算趋势柱高度百分比 */
function getTrendBarHeight(value: number) {
  if (maxTrendMessages.value <= 0 || value <= 0) {
    return '6%'
  }
  return `${Math.max(10, Math.round((value / maxTrendMessages.value) * 100))}%`
}

/** 格式化趋势横轴日期文案：今天显示「今天」，其余显示 MM-DD */
function formatTrendAxisLabel(time?: string) {
  if (!time) {
    return ''
  }
  const today = dayjs().format('YYYY-MM-DD')
  return time === today ? '今天' : time.slice(5)
}

/** 切换统计天数：加载期间禁用切换，保持单次互斥请求 */
function handleChangeDays(days: number) {
  if (usageLoading.value || usageDays.value === days) {
    return
  }
  usageDays.value = days
  selectedTrendIndex.value = undefined
  getUsage()
}

/** 打开用量分析页面 */
function handleOpenUsage() {
  uni.navigateTo({ url: '/pages-ai1/usage/index' })
}

/** 加载使用概览 */
async function getUsage() {
  if (usageLoading.value) {
    return
  }
  usageLoading.value = true
  try {
    usage.value = await getUsageMy(usageDays.value)
    usageError.value = false
  } catch {
    usage.value = undefined
    usageError.value = true
  } finally {
    usageLoading.value = false
  }
}

defineExpose({ getUsage })
</script>

<template>
  <!-- 使用概览：只统计当前登录用户 -->
  <view class="mb-16rpx flex flex-wrap items-center gap-12rpx">
    <text class="text-30rpx text-[#333] font-semibold">使用概览</text>
    <wd-tag type="primary" variant="light">
      我的
    </wd-tag>
    <view
      v-if="hasAccessByCodes(['ai1:usage:query'])"
      class="ml-auto flex items-center gap-4rpx text-24rpx text-[#1677ff]"
      @click="handleOpenUsage"
    >
      <text>用量分析</text>
      <wd-icon name="arrow-right" size="24rpx" color="#1677ff" />
    </view>
  </view>

  <!-- 统计周期切换与日期范围 -->
  <view class="mb-20rpx flex flex-wrap items-center justify-between gap-12rpx">
    <view class="flex items-center gap-12rpx">
      <view
        v-for="days in AI_HOME_USAGE_DAYS"
        :key="days"
        class="rounded-full px-20rpx py-8rpx text-22rpx"
        :class="[
          usageDays === days ? 'bg-[#1677ff] text-white font-medium' : 'bg-white text-[#666]',
          usageLoading ? 'opacity-60' : '',
        ]"
        @click="handleChangeDays(days)"
      >
        近 {{ days }} 天
      </view>
    </view>
    <view class="flex items-center gap-12rpx">
      <text v-if="usage" class="text-22rpx text-[#999]">
        {{ formatDateOnly(usage.beginTime) }} 至 {{ formatDateOnly(usage.endTime) }}
      </text>
      <view class="h-48rpx w-48rpx flex items-center justify-center rounded-full bg-white" @click="getUsage">
        <wd-loading v-if="usageLoading" size="26rpx" />
        <wd-icon v-else name="refresh" size="28rpx" color="#666" />
      </view>
    </view>
  </view>

  <!-- 指标与消息趋势 -->
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <view v-if="usageLoading && !usage" class="py-60rpx text-center">
      <wd-loading />
    </view>
    <view v-else-if="usageError" class="py-60rpx text-center text-26rpx text-[#999]" @click="getUsage">
      使用概览暂不可用，点击重试
    </view>
    <template v-else>
      <view class="grid grid-cols-2 gap-16rpx">
        <view
          v-for="metric in usageMetrics"
          :key="metric.label"
          class="rounded-10rpx bg-[#fafafa] p-20rpx"
        >
          <view class="text-22rpx text-[#999]">
            {{ metric.label }}
          </view>
          <view class="mt-8rpx truncate text-[#333]">
            <text class="text-36rpx font-semibold">{{ metric.value }}</text>
            <text v-if="metric.unit" class="ml-6rpx text-22rpx text-[#666]">{{ metric.unit }}</text>
          </view>
          <view class="mt-6rpx truncate text-20rpx text-[#999]">
            <text>{{ metric.tip }}</text>
            <text
              v-if="metric.delta"
              class="ml-6rpx"
              :class="{
                'text-[#52c41a]': metric.delta.startsWith('+'),
                'text-[#f5222d]': metric.delta.startsWith('-'),
              }"
            >
              {{ metric.delta }}
            </text>
          </view>
        </view>
      </view>

      <view v-if="usage?.unknownUsageCount" class="mt-12rpx text-20rpx text-[#999]">
        注：Token 合计只累加对话请求中用量已知的部分，另有 {{ usage.unknownUsageCount }} 次请求未取得用量
      </view>

      <!-- 消息趋势 -->
      <view class="mt-24rpx border-t border-t-[#f0f0f0] border-t-solid pt-24rpx">
        <view class="mb-12rpx flex items-center gap-12rpx">
          <text class="text-28rpx text-[#333] font-semibold">消息趋势</text>
          <text class="text-22rpx text-[#999]">每日会话消息数（条）</text>
        </view>
        <view v-if="trendEmpty" class="py-48rpx text-center text-24rpx text-[#999]">
          近 {{ usageDays }} 天暂无会话消息
        </view>
        <template v-else>
          <!-- 选中日期详情 -->
          <view v-if="activeTrend" class="mb-16rpx flex flex-wrap items-center justify-between gap-8rpx rounded-8rpx bg-[#f7f8fa] px-16rpx py-10rpx text-22rpx text-[#666]">
            <text class="text-[#333] font-medium">{{ activeTrend.time }}</text>
            <text>消息数 {{ activeTrend.messageCount }} 条 · 会话数 {{ activeTrend.sessionCount }} 个</text>
          </view>
          <!-- 按日柱状趋势 -->
          <view class="h-180rpx flex items-end gap-6rpx px-4rpx pt-12rpx">
            <view
              v-for="(item, index) in trends"
              :key="item.time"
              class="h-full min-w-0 flex flex-1 flex-col justify-end"
              @click="selectedTrendIndex = index"
            >
              <view
                class="w-full rounded-t-4rpx transition-all"
                :style="{
                  height: getTrendBarHeight(item.messageCount),
                  backgroundColor: index === activeTrendIndex ? '#1677ff' : item.messageCount > 0 ? '#79bbff' : '#ebeef5',
                }"
              />
            </view>
          </view>
          <!-- 横轴起止与中点时间刻度 -->
          <view class="mt-10rpx flex items-center justify-between text-20rpx text-[#999]">
            <text>{{ formatTrendAxisLabel(trends[0]?.time) }}</text>
            <text v-if="trends.length > 2">{{ formatTrendAxisLabel(trends[Math.floor(trends.length / 2)]?.time) }}</text>
            <text>{{ formatTrendAxisLabel(trends[trends.length - 1]?.time) }}</text>
          </view>
        </template>
      </view>
    </template>
  </view>

  <!-- Agent 消息占比 -->
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <view class="mb-16rpx flex items-center justify-between">
      <text class="text-28rpx text-[#333] font-semibold">Agent 消息占比</text>
      <text class="text-22rpx text-[#999]">近 {{ usageDays }} 天</text>
    </view>
    <view v-if="usageLoading && !usage" class="py-60rpx text-center">
      <wd-loading />
    </view>
    <view v-else-if="usageError || agentShares.length === 0" class="py-48rpx text-center text-24rpx text-[#999]">
      {{ usageError ? '暂不可用，请稍后重试' : `近 ${usageDays} 天暂无会话消息` }}
    </view>
    <template v-else>
      <view class="mb-12rpx flex items-baseline gap-8rpx">
        <text class="text-36rpx text-[#333] font-semibold">{{ shareTotal.toLocaleString() }}</text>
        <text class="text-22rpx text-[#999]">条消息</text>
      </view>
      <!-- 分段占比条 -->
      <view class="mb-20rpx h-18rpx flex overflow-hidden rounded-full bg-[#f0f0f0]">
        <view
          v-for="share in agentShares"
          :key="share.key"
          class="h-full"
          :style="{ width: `${share.ratio}%`, backgroundColor: share.color }"
        />
      </view>
      <!-- 各项明细 -->
      <view class="flex flex-col gap-12rpx">
        <view
          v-for="share in agentShares"
          :key="share.key"
          class="flex items-center text-24rpx"
        >
          <view class="mr-12rpx h-16rpx w-16rpx shrink-0 rounded-full" :style="{ backgroundColor: share.color }" />
          <text class="min-w-0 flex-1 truncate text-[#666]">{{ share.name }}</text>
          <text class="ml-16rpx shrink-0 text-[#333] font-medium">{{ share.messageCount.toLocaleString() }}</text>
          <text class="w-100rpx shrink-0 text-right text-[#999]">{{ share.percent }}</text>
        </view>
      </view>
    </template>
  </view>
</template>
