<template>
  <!-- 趋势：按日 / 按小时切换，横轴按真实时间比例映射到 2%~98%，缺失值保留为空不画为 0 -->
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <!-- 标题与粒度切换 -->
    <view class="mb-20rpx flex items-center justify-between gap-16rpx">
      <view class="flex items-center gap-12rpx">
        <text class="text-30rpx text-[#333] font-semibold">趋势</text>
        <view v-if="loading && list.length > 0" class="flex items-center gap-6rpx text-22rpx text-[#1677ff]">
          <wd-loading size="22rpx" />
          <text>更新中...</text>
        </view>
      </view>
      <view
        class="flex items-center rounded-full bg-[#f5f5f5] p-4rpx"
        :class="{ 'opacity-60 pointer-events-none': loading || disabled }"
      >
        <view
          v-for="item in GRANULARITY_OPTIONS"
          :key="item.value"
          class="rounded-full px-22rpx py-8rpx text-22rpx transition-all"
          :class="granularity === item.value ? 'bg-white text-[#1677ff] font-medium shadow-sm' : 'text-[#666]'"
          @click="handleGranularityChange(item.value)"
        >
          {{ item.label }}
        </view>
      </view>
    </view>

    <!-- 趋势分类页签 -->
    <view class="mb-20rpx flex gap-12rpx border-b border-b-[#f0f0f0] border-b-solid pb-16rpx">
      <view
        v-for="tab in TREND_TABS"
        :key="tab.value"
        class="rounded-full px-24rpx py-8rpx text-24rpx"
        :class="trendTab === tab.value ? 'bg-[#ecf5ff] text-[#1677ff] font-medium' : 'bg-[#f7f8fa] text-[#666]'"
        @click="trendTab = tab.value"
      >
        {{ tab.label }}
      </view>
    </view>

    <!-- 加载、错误、空态 -->
    <view v-if="loading && list.length === 0" class="py-80rpx text-center">
      <wd-loading />
    </view>
    <view v-else-if="error" class="py-60rpx text-center text-26rpx text-[#999]" @click="reload">
      趋势暂不可用，点击稍后重试
    </view>
    <view v-else-if="empty" class="py-60rpx text-center text-26rpx text-[#999]">
      范围内暂无记录，请调整筛选条件
    </view>
    <view v-else class="transition-opacity" :class="{ 'opacity-55 pointer-events-none': loading }">
      <!-- 图例说明 -->
      <view class="mb-16rpx flex flex-wrap items-center gap-20rpx text-22rpx text-[#666]">
        <view v-for="legend in currentLegends" :key="legend.label" class="flex items-center gap-8rpx">
          <view
            class="h-14rpx w-14rpx shrink-0"
            :class="legend.dot ? 'rounded-full' : 'rounded-2rpx'"
            :style="{ backgroundColor: legend.color }"
          />
          <text>{{ legend.label }}</text>
        </view>
      </view>

      <!-- 当前选中时间点指标摘要（缺失值展示 - / —，不展示为 0） -->
      <view v-if="activePoint" class="mb-20rpx rounded-10rpx bg-[#f7f8fa] px-20rpx py-14rpx">
        <view class="text-24rpx text-[#333] font-medium">
          {{ activePoint.raw.time }}
        </view>
        <view class="mt-6rpx flex flex-wrap gap-x-24rpx gap-y-4rpx text-22rpx text-[#666]">
          <template v-if="trendTab === 'user'">
            <text>活跃用户：{{ formatUsageCount(activePoint.raw.activeUserCount) }}</text>
            <text>会话数：{{ formatUsageCount(activePoint.raw.sessionCount) }}</text>
            <text>消息数：{{ formatUsageCount(activePoint.raw.messageCount) }}</text>
          </template>
          <template v-else-if="trendTab === 'token'">
            <text>输入 Token：{{ formatUsageTokens(activePoint.raw.inputTokens) }}</text>
            <text>输出 Token：{{ formatUsageTokens(activePoint.raw.outputTokens) }}</text>
            <text>缓存命中率：{{ formatUsageRate(activePoint.raw.cacheHitRate) }}</text>
          </template>
          <template v-else>
            <text>请求数：{{ formatUsageCount(activePoint.raw.requestCount) }}</text>
            <text>失败数：{{ formatUsageCount(activePoint.raw.failCount) }}</text>
          </template>
        </view>
      </view>

      <!-- 时间轴图形区：整段按真实时间比映射到 2%~98%，相邻点宽度与真实点距一致 -->
      <view class="relative h-240rpx border-b border-b-[#e4e7ed] border-b-solid pt-16rpx">
        <!-- 纵轴参考虚线 -->
        <view class="pointer-events-none absolute inset-x-0 top-16rpx border-t border-t-[#f0f0f0] border-t-dashed" />
        <view class="pointer-events-none absolute inset-x-0 top-1/2 border-t border-t-[#f0f0f0] border-t-dashed" />

        <!-- 各时间点柱体 / 命中率圆点 -->
        <view
          v-for="point in plottedPoints"
          :key="point.raw.time"
          class="absolute bottom-0 top-16rpx flex items-end justify-center -translate-x-1/2"
          :style="{ left: `${point.xPercent}%`, width: `${slotWidthPercent}%` }"
          @click="selectedTime = point.raw.time"
        >
          <!-- 用户与会话：同一时间桶内各系列保持并排窄柱，不互相遮盖且不越界相邻桶 -->
          <template v-if="trendTab === 'user'">
            <view
              class="h-full flex items-end justify-center"
              :class="isDense ? 'w-[90%] gap-0' : 'w-4/5 gap-1px'"
            >
              <view
                v-if="point.raw.activeUserCount > 0 || (!isDense && point.hasActivity)"
                class="max-w-10rpx min-w-0 flex-1 rounded-t-2rpx"
                :style="{
                  height: getScaleHeight(point.raw.activeUserCount, maxUserScale),
                  backgroundColor: point.isActive ? '#2fb38a' : '#2fb38a99',
                }"
              />
              <view
                v-if="point.raw.sessionCount > 0 || (!isDense && point.hasActivity)"
                class="max-w-10rpx min-w-0 flex-1 rounded-t-2rpx"
                :style="{
                  height: getScaleHeight(point.raw.sessionCount, maxUserScale),
                  backgroundColor: point.isActive ? '#f0a23a' : '#f0a23a99',
                }"
              />
              <view
                v-if="point.raw.messageCount > 0 || (!isDense && point.hasActivity)"
                class="max-w-10rpx min-w-0 flex-1 rounded-t-2rpx"
                :style="{
                  height: getScaleHeight(point.raw.messageCount, maxUserScale),
                  backgroundColor: point.isActive ? '#409eff' : '#409eff99',
                }"
              />
            </view>
          </template>

          <!-- Token：输入 + 输出堆叠柱（未知或空桶留空不画 0），缓存命中率独立 0~100% 圆点 -->
          <template v-else-if="trendTab === 'token'">
            <view
              v-if="point.hasTokenBar"
              class="max-w-24rpx min-w-1px w-4/5 flex flex-col justify-end overflow-hidden rounded-t-4rpx"
              :style="{ height: getScaleHeight(point.tokenSum, maxTokenScale) }"
            >
              <view
                v-if="point.raw.outputTokens != null && point.raw.outputTokens > 0"
                class="w-full"
                :style="{
                  flexGrow: point.raw.outputTokens,
                  backgroundColor: point.isActive ? '#2fb38a' : '#2fb38ab3',
                }"
              />
              <view
                v-if="point.raw.inputTokens != null && point.raw.inputTokens > 0"
                class="w-full"
                :style="{
                  flexGrow: point.raw.inputTokens,
                  backgroundColor: point.isActive ? '#409eff' : '#409effb3',
                }"
              />
              <view
                v-if="point.tokenSum === 0"
                class="h-4rpx w-full bg-[#dcdfe6]"
              />
            </view>
            <!-- 缓存命中率：null 时不渲染圆点，显式 0 渲染在底线 0% -->
            <view
              v-if="point.raw.cacheHitRate != null && Number.isFinite(point.raw.cacheHitRate)"
              class="pointer-events-none absolute rounded-full bg-[#f0a23a]"
              :class="isDense ? 'h-8rpx w-8rpx' : 'h-14rpx w-14rpx border-2rpx border-white border-solid'"
              :style="{ bottom: `calc(${Math.max(0, Math.min(100, point.raw.cacheHitRate))}% - ${isDense ? '4rpx' : '7rpx'})` }"
            />
          </template>

          <!-- 请求：请求数与失败数始终并排，失败数等于请求数时互不遮挡 -->
          <template v-else>
            <view
              class="h-full flex items-end justify-center"
              :class="isDense ? 'w-[90%] gap-0' : 'w-4/5 gap-1px'"
            >
              <view
                v-if="point.raw.requestCount > 0 || (!isDense && point.hasActivity)"
                class="max-w-14rpx min-w-0 flex-1 rounded-t-2rpx"
                :style="{
                  height: getScaleHeight(point.raw.requestCount, maxRequestScale),
                  backgroundColor: point.isActive ? '#409eff' : '#409eff99',
                }"
              />
              <view
                v-if="point.raw.failCount > 0"
                class="max-w-14rpx min-w-0 flex-1 rounded-t-2rpx"
                :style="{
                  height: getScaleHeight(point.raw.failCount, maxRequestScale),
                  backgroundColor: point.isActive ? '#f5222d' : '#f5222db3',
                }"
              />
            </view>
          </template>

          <!-- 选中态底标 -->
          <view
            v-if="point.isActive"
            class="pointer-events-none absolute bottom-0 h-4rpx max-w-16rpx w-full rounded-full bg-[#1677ff]"
          />
        </view>
      </view>

      <!-- 横轴真实时间刻度：首、中、尾落在真实日/小时整点边界并按坐标对齐 -->
      <view class="relative mt-10rpx h-32rpx text-20rpx text-[#999]">
        <text
          v-for="(tick, idx) in axisTicks"
          :key="idx"
          class="absolute top-0 whitespace-nowrap"
          :class="{
            '-translate-x-1/2': tick.align === 'center',
            '-translate-x-full': tick.align === 'right',
          }"
          :style="{
            left: tick.align === 'left' ? '0%' : tick.align === 'right' ? '100%' : `${tick.xPercent}%`,
          }"
        >
          {{ tick.label }}
        </text>
      </view>

      <!-- 时间序列展开列表：仅包含真实有活动的时间点，不含补零空桶 -->
      <view v-if="activeRows.length > 0" class="mt-20rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx">
        <view class="flex items-center justify-between text-22rpx text-[#666]" @click="showTable = !showTable">
          <text>有记录时间点（{{ activeRows.length }} 条）</text>
          <view class="flex items-center gap-4rpx text-[#1677ff]">
            <text>{{ showTable ? '收起' : '展开' }}</text>
            <wd-icon :name="showTable ? 'arrow-up' : 'arrow-down'" size="22rpx" color="#1677ff" />
          </view>
        </view>
        <view v-if="showTable" class="mt-12rpx max-h-380rpx overflow-y-auto">
          <view
            v-for="row in activeRows"
            :key="row.time"
            class="flex items-center justify-between gap-12rpx border-b border-b-[#f5f5f5] border-b-solid py-12rpx text-22rpx"
            @click="selectedTime = row.time"
          >
            <text class="shrink-0 text-[#333]">{{ row.time }}</text>
            <text v-if="trendTab === 'user'" class="truncate text-right text-[#666]">
              用户 {{ formatUsageCount(row.activeUserCount) }} · 会话 {{ formatUsageCount(row.sessionCount) }} · 消息 {{ formatUsageCount(row.messageCount) }}
            </text>
            <text v-else-if="trendTab === 'token'" class="truncate text-right text-[#666]">
              入 {{ formatUsageTokens(row.inputTokens) }} · 出 {{ formatUsageTokens(row.outputTokens) }} · 命中 {{ formatUsageRate(row.cacheHitRate) }}
            </text>
            <text v-else class="truncate text-right text-[#666]">
              请求 {{ formatUsageCount(row.requestCount) }} · 失败 {{ formatUsageCount(row.failCount) }}
            </text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiUsageReqVO, AiUsageTrendRespVO } from '@/api/ai1/usage'
import dayjs from 'dayjs'
import { computed, ref, shallowRef } from 'vue'
import { getUsageTrendList } from '@/api/ai1/usage'
import { formatUsageCount, formatUsageRate, formatUsageTokens } from '@/pages-ai1/utils/format'
import { AiUsageGranularityEnum } from '@/utils/constants'
import { formatDate, toTimestamp } from '@/utils/date'

const props = defineProps<{
  disabled?: boolean // 外层查询期间禁用粒度切换与重试
}>()

const GRANULARITY_OPTIONS = [ // 趋势统计粒度
  { label: '按日', value: AiUsageGranularityEnum.DAY },
  { label: '按小时', value: AiUsageGranularityEnum.HOUR },
]

const TREND_TABS: { label: string, value: 'user' | 'token' | 'request' }[] = [ // 趋势维度页签
  { label: '用户与会话', value: 'user' },
  { label: 'Token', value: 'token' },
  { label: '请求', value: 'request' },
]

const trendTab = ref<'user' | 'token' | 'request'>('user') // 当前趋势页签
const granularity = ref<string>(AiUsageGranularityEnum.DAY) // 统计粒度
const loading = ref(false) // 加载中
const error = ref(false) // 是否加载失败
const list = ref<AiUsageTrendRespVO[]>([]) // 趋势列表
const selectedTime = ref<string>() // 当前点击选中的时间点
const showTable = ref(false) // 是否展开时间点列表
const loaded = shallowRef<{ granularity: string, beginTime?: string[] }>({
  granularity: AiUsageGranularityEnum.DAY,
}) // 已加载数据对应的粒度与时间范围：切换粒度后、新数据返回前，横轴仍按旧数据展示

let lastQueryParams: AiUsageReqVO = {} // 最近一次提交的筛选条件
let inflight: Promise<void> | undefined // 当前进行中的趋势请求，用于串行单次执行

/** 将后端返回的 yyyy-MM-dd 或 yyyy-MM-dd HH:00 按本地时区转为毫秒时间戳（兼容 iOS JSCore） */
function parseTrendTime(time: string) {
  const normalized = time.length === 10
    ? `${time.replace(/-/g, '/')} 00:00:00`
    : `${time.replace(/-/g, '/')}:00`
  return new Date(normalized).getTime()
}

/** 判断时间点是否存在真实活动（区分后端补零空桶与有真实请求但显式 Token 0 的桶） */
function hasTrendActivity(item: AiUsageTrendRespVO) {
  return Boolean(
    item.requestCount
    || item.messageCount
    || item.sessionCount
    || item.activeUserCount
    || item.failCount
    || item.cacheCoveredRequestCount
    || item.cacheEligibleRequestCount
    || item.cacheHitRate != null
    || item.cacheReadInputTokens != null
    || item.cacheCoveredInputTokens != null
    || (item.inputTokens ?? 0) > 0
    || (item.outputTokens ?? 0) > 0
    || (item.totalTokens ?? 0) > 0,
  )
}

const isHour = computed(() => loaded.value.granularity === AiUsageGranularityEnum.HOUR) // 已加载数据是否为按小时

const empty = computed(() => { // 趋势是否全空
  return list.value.length === 0 || list.value.every(item => !hasTrendActivity(item))
})

const currentLegends = computed(() => { // 当前页签的图例
  if (trendTab.value === 'user') {
    return [
      { label: '活跃用户', color: '#2fb38a', dot: false },
      { label: '会话数', color: '#f0a23a', dot: false },
      { label: '消息数', color: '#409eff', dot: false },
    ]
  }
  if (trendTab.value === 'token') {
    return [
      { label: '输入 Token', color: '#409eff', dot: false },
      { label: '输出 Token', color: '#2fb38a', dot: false },
      { label: '缓存命中率', color: '#f0a23a', dot: true },
    ]
  }
  return [
    { label: '请求数', color: '#409eff', dot: false },
    { label: '失败数', color: '#f5222d', dot: false },
  ]
})

const timeBounds = computed(() => { // 横轴真实时间起止：覆盖查询区间与实际点，留半个粒度供线性映射到 2%~98%
  const unit: 'hour' | 'day' = isHour.value ? 'hour' : 'day'
  const interval = (isHour.value ? 1 : 24) * 3600 * 1000
  const beginTime = loaded.value.beginTime
  const points = list.value.map(item => parseTrendTime(item.time)).filter(ts => !Number.isNaN(ts))
  let startBase = beginTime?.[0]
    ? dayjs(toTimestamp(beginTime[0])).startOf(unit).valueOf()
    : (points[0] ?? 0)
  let endBase = beginTime?.[1]
    ? dayjs(toTimestamp(beginTime[1])).startOf(unit).valueOf()
    : (points[points.length - 1] ?? startBase)
  if (points.length > 0) {
    startBase = Math.min(startBase, points[0])
    endBase = Math.max(endBase, points[points.length - 1])
  }
  const bucketCount = Math.max(1, Math.round((endBase - startBase) / interval) + 1)
  const min = startBase - interval / 2
  const max = Math.max(endBase + interval / 2, min + interval)
  return { startBase, endBase, min, max, interval, bucketCount, unit }
})

/** 将时间戳线性映射到横轴 2%~98% 区间，保持全区间严格等比不合并首尾小时 */
function toAxisPercent(ts: number) {
  const { min, max, bucketCount } = timeBounds.value
  if (bucketCount <= 1 || max <= min) {
    return 50
  }
  return 2 + ((ts - min) / (max - min)) * 96
}

const slotWidthPercent = computed(() => { // 单个时间点柱槽与点击热区宽度：严格匹配真实相邻点距
  return Math.min(12, 96 / timeBounds.value.bucketCount)
})

const isDense = computed(() => timeBounds.value.bucketCount > 36) // 密集时间点模式

const defaultActiveTime = computed(() => { // 默认高亮最新一条有真实活动的时间点
  for (let i = list.value.length - 1; i >= 0; i--) {
    const item = list.value[i]
    if (hasTrendActivity(item)) {
      return item.time
    }
  }
  return list.value[list.value.length - 1]?.time
})

const plottedPoints = computed(() => { // 计算真实时间坐标与指标汇总
  const currentSelected = selectedTime.value && list.value.some(item => item.time === selectedTime.value)
    ? selectedTime.value
    : defaultActiveTime.value
  return list.value.map((raw) => {
    const ts = parseTrendTime(raw.time)
    const xPercent = toAxisPercent(ts)
    const hasActivity = hasTrendActivity(raw)
    const hasKnownToken = raw.inputTokens != null || raw.outputTokens != null
    const tokenSum = (raw.inputTokens ?? 0) + (raw.outputTokens ?? 0)
    const hasTokenBar = hasKnownToken && (tokenSum > 0 || hasActivity)
    return {
      raw,
      ts,
      xPercent,
      hasActivity,
      hasKnownToken,
      hasTokenBar,
      tokenSum,
      isActive: raw.time === currentSelected,
    }
  })
})

const activePoint = computed(() => { // 当前查看的时间点
  return plottedPoints.value.find(item => item.isActive) || plottedPoints.value[plottedPoints.value.length - 1]
})

const maxUserScale = computed(() => { // 用户与会话纵轴最大值
  return Math.max(
    1,
    ...list.value.map(item => Math.max(item.activeUserCount || 0, item.sessionCount || 0, item.messageCount || 0)),
  )
})

const maxTokenScale = computed(() => { // Token 纵轴最大值
  return Math.max(
    1,
    ...plottedPoints.value.filter(item => item.hasTokenBar).map(item => item.tokenSum),
  )
})

const maxRequestScale = computed(() => { // 请求纵轴最大值
  return Math.max(
    1,
    ...list.value.map(item => Math.max(item.requestCount || 0, item.failCount || 0)),
  )
})

const axisTicks = computed(() => { // 横轴刻度：首、中、尾均对齐真实日 / 小时整点边界
  const { startBase, endBase, interval, unit } = timeBounds.value
  const fmt = isHour.value ? 'MM-DD HH:mm' : 'MM-DD'
  const totalSteps = Math.max(0, Math.round((endBase - startBase) / interval))
  if (totalSteps === 0) {
    return [{ label: formatDate(startBase, fmt), xPercent: 50, align: 'center' as const }]
  }
  if (totalSteps === 1) {
    return [
      { label: formatDate(startBase, fmt), xPercent: toAxisPercent(startBase), align: 'left' as const },
      { label: formatDate(endBase, fmt), xPercent: toAxisPercent(endBase), align: 'right' as const },
    ]
  }
  const midTs = dayjs(startBase).add(Math.floor(totalSteps / 2), unit).startOf(unit).valueOf()
  return [
    { label: formatDate(startBase, fmt), xPercent: toAxisPercent(startBase), align: 'left' as const },
    { label: formatDate(midTs, fmt), xPercent: toAxisPercent(midTs), align: 'center' as const },
    { label: formatDate(endBase, fmt), xPercent: toAxisPercent(endBase), align: 'right' as const },
  ]
})

const activeRows = computed(() => { // 有实际业务记录的时间点（倒序方便手机查看最新，排除补零空桶）
  return [...list.value].filter(hasTrendActivity).reverse()
})

/** 按最大值计算柱高百分比：显式 0 值保留底线，正值至少 8% */
function getScaleHeight(value: number | null | undefined, max: number) {
  if (value === null || value === undefined) {
    return '0%'
  }
  if (value <= 0) {
    return '3%'
  }
  return `${Math.max(8, Math.round((value / max) * 100))}%`
}

/** 切换按日 / 按小时粒度：加载期间禁用并发切换 */
function handleGranularityChange(next: string) {
  if (loading.value || props.disabled || granularity.value === next) {
    return
  }
  granularity.value = next
  selectedTime.value = undefined
  loadData()
}

/** 加载趋势数据：串行单次执行，新请求返回前保留旧数据并展示更新态 */
async function loadData(params?: AiUsageReqVO) {
  if (inflight) {
    await inflight
  }
  if (params) {
    lastQueryParams = { ...params, beginTime: params.beginTime ? [...params.beginTime] : undefined }
  }
  const requestParams = { ...lastQueryParams, granularity: granularity.value }
  const task = (async () => {
    loading.value = true
    error.value = false
    try {
      list.value = await getUsageTrendList(requestParams)
      loaded.value = { granularity: requestParams.granularity, beginTime: requestParams.beginTime }
    } catch {
      error.value = true
      list.value = []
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

/** 重试当前趋势请求 */
function reload() {
  if (loading.value || props.disabled) {
    return
  }
  loadData()
}

defineExpose({ loadData, loading })
</script>
