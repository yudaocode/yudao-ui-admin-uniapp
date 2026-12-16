<script lang="ts" setup>
import type { AiRequestLogPageReqVO, AiRequestLogStatisticsRespVO } from '@/api/ai1/request-log'

import { ref } from 'vue'

import { getRequestLogStatistics } from '@/api/ai1/request-log'
import { formatTokenCount } from '@/pages-ai1/utils'
import { formatNumber } from '@/utils/number'

const loading = ref(false)
const statistics = ref<AiRequestLogStatisticsRespVO>() // 筛选结果统计；未加载或加载失败时为空，不展示 0

/** 查询筛选结果统计 */
async function getStatistics(params: AiRequestLogPageReqVO) {
  if (loading.value) {
    return
  }
  loading.value = true
  statistics.value = undefined
  try {
    statistics.value = await getRequestLogStatistics({ ...params }).catch(() => undefined)
  } finally {
    loading.value = false
  }
}

defineExpose({ getStatistics, loading })
</script>

<template>
  <!-- 统计：后端按同一筛选条件统计全部匹配记录 -->
  <view class="grid grid-cols-2 mb-24rpx gap-16rpx">
    <view class="rounded-12rpx bg-white p-20rpx shadow-sm">
      <view class="text-22rpx text-[#999]">
        请求总数
      </view>
      <view class="mt-8rpx text-34rpx text-[#333] font-semibold">
        {{ statistics ? formatNumber(statistics.requestCount) : '' }}
      </view>
      <view class="mt-6rpx text-20rpx text-[#999]">
        <template v-if="statistics">
          成功 {{ formatNumber(statistics.successCount) }} / 失败 {{ formatNumber(statistics.failCount) }} / 取消 {{ formatNumber(statistics.cancelCount) }}
        </template>
      </view>
    </view>
    <view class="rounded-12rpx bg-white p-20rpx shadow-sm">
      <view class="text-22rpx text-[#999]">
        已知输入 Token 合计
      </view>
      <view class="mt-8rpx text-34rpx text-[#333] font-semibold">
        {{ statistics ? formatTokenCount(statistics.inputTokens) : '' }}
      </view>
      <view class="mt-6rpx text-20rpx text-[#999]">
        仅累加已返回输入用量的请求
      </view>
    </view>
    <view class="rounded-12rpx bg-white p-20rpx shadow-sm">
      <view class="text-22rpx text-[#999]">
        已知输出 Token 合计
      </view>
      <view class="mt-8rpx text-34rpx text-[#333] font-semibold">
        {{ statistics ? formatTokenCount(statistics.outputTokens) : '' }}
      </view>
      <view class="mt-6rpx text-20rpx text-[#999]">
        仅累加已返回输出用量的请求
      </view>
    </view>
    <view class="rounded-12rpx bg-white p-20rpx shadow-sm">
      <view class="text-22rpx text-[#999]">
        完整用量合计 Token
      </view>
      <view class="mt-8rpx text-34rpx text-[#333] font-semibold">
        {{ statistics ? formatTokenCount(statistics.totalTokens) : '' }}
      </view>
      <view class="mt-6rpx text-20rpx text-[#999]">
        <template v-if="statistics">
          完整用量 {{ formatNumber(statistics.knownUsageCount) }} 条，用量未知 {{ formatNumber(statistics.unknownUsageCount) }} 条
        </template>
      </view>
    </view>
  </view>
</template>
