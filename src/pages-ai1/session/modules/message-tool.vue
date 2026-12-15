<script lang="ts" setup>
import type { SessionMessageToolCall } from '@/api/ai1/session/message'

import { computed, ref, watch } from 'vue'

import { AiToolCallStatusEnum } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'

const props = defineProps<{
  toolCall: SessionMessageToolCall // 工具调用
}>()

const expanded = ref(props.toolCall.status === AiToolCallStatusEnum.RUNNING) // 是否展开入参与结果；历史消息默认收起

/** 执行结束时，自动收起一次 */
watch(() => props.toolCall.status, (_, oldStatus) => {
  if (oldStatus === AiToolCallStatusEnum.RUNNING) {
    expanded.value = false
  }
})

const statusInfo = computed(() => {
  switch (props.toolCall.status) {
    case AiToolCallStatusEnum.SUCCESS:
      return undefined
    case AiToolCallStatusEnum.RUNNING:
      return { label: '执行中', color: '#1677ff' }
    case AiToolCallStatusEnum.FAILED:
      return { label: '失败', color: '#f5222d' }
    default:
      return { label: '结果未知', color: '#fa8c16' }
  }
}) // 状态展示：成功时不展示
const inputText = computed(() => JSON.stringify(props.toolCall.input ?? {}, null, 2))
const costText = computed(() => {
  const { startTime, endTime } = props.toolCall
  if (!startTime || !endTime) {
    return ''
  }
  return formatMsDuration(endTime - startTime)
})
</script>

<template>
  <!-- 工具调用：执行时展开，结束后自动收起一次，之后由用户点击切换 -->
  <view>
    <view class="max-w-full inline-flex items-center gap-8rpx py-6rpx text-24rpx text-[#999]" @click="expanded = !expanded">
      <wd-icon name="arrow-right" size="22rpx" color="#999" :custom-class="expanded ? 'rotate-90 transition-transform' : 'transition-transform'" />
      <text class="min-w-0 truncate">{{ toolCall.title || toolCall.name }}</text>
      <!-- 成功时只给耗时，其它状态给出文案 -->
      <text v-if="statusInfo" class="shrink-0" :style="{ color: statusInfo.color }">{{ statusInfo.label }}</text>
      <text v-else-if="costText" class="shrink-0">{{ costText }}</text>
    </view>
    <!-- 入参与结果 -->
    <view v-if="expanded" class="mb-12rpx ml-8rpx border-l-4rpx border-l-[#eee] border-l-solid pl-20rpx text-24rpx text-[#999] leading-40rpx">
      <view class="mb-6rpx">
        工具 {{ toolCall.name }}<text v-if="costText"> · 耗时 {{ costText }}</text>
      </view>
      <view class="mb-6rpx">
        入参
      </view>
      <view class="tool-pre">
        {{ inputText }}
      </view>
      <template v-if="toolCall.output">
        <view class="mb-6rpx mt-12rpx">
          结果
        </view>
        <view class="tool-pre">
          {{ toolCall.output }}
        </view>
      </template>
      <template v-if="toolCall.error">
        <view class="mb-6rpx mt-12rpx text-[#f5222d]">
          错误
        </view>
        <view class="tool-pre text-[#f5222d]">
          {{ toolCall.error }}
        </view>
      </template>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.tool-pre {
  max-height: 480rpx;
  padding: 12rpx 16rpx;
  overflow: auto;
  font-family: monospace;
  font-size: 22rpx;
  line-height: 1.6;
  word-break: break-all;
  white-space: pre-wrap;
  background: #f7f8fa;
  border-radius: 8rpx;
}
</style>
