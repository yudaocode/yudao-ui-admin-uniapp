<template>
  <!-- 思维导图预览 -->
  <view class="rounded-16rpx bg-white p-24rpx shadow-sm">
    <view class="mb-16rpx flex items-center justify-between gap-16rpx">
      <view class="flex items-center gap-12rpx">
        <text class="text-30rpx text-[#222] font-semibold">思维导图预览</text>
        <wd-tag v-if="statusTag" :type="statusTag.type" variant="light">
          {{ statusTag.label }}
        </wd-tag>
      </view>
      <wd-button v-if="generating" size="small" variant="plain" @click="emit('stop')">
        终止生成
      </wd-button>
    </view>
    <!-- Token 用量：只有 AI 生成的请求展示 -->
    <view v-if="showUsage" class="mb-16rpx">
      <view v-if="status === 'fail' || status === 'empty'" class="mb-8rpx text-22rpx text-[#999]">
        本次请求
      </view>
      <TokenUsage
        :input-tokens="usage?.inputTokens"
        :output-tokens="usage?.outputTokens"
        :total-tokens="usage?.totalTokens"
        :pending="generating"
      />
    </view>
    <!-- 生成中展示流式 Markdown，结束后渲染导图 -->
    <YdMarkdown v-if="generating" :content="streamContent" />
    <YdMindMap v-else-if="content" :content="content" />
    <view v-else class="py-60rpx text-center text-26rpx text-[#999]">
      暂无内容
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiMindMapGenerateRespVO } from '@/api/ai1/mindmap'
import type { MindMapStatus } from '../constants'
import { computed } from 'vue'
import TokenUsage from '@/pages-ai1/components/token-usage.vue'
import YdMarkdown from '@/pages-ai1/components/yd-markdown/yd-markdown.vue'
import YdMindMap from '@/pages-ai1/components/yd-mind-map/yd-mind-map.vue'

const props = defineProps<{
  content: string // 画布渲染的 Markdown
  streamContent: string // 本次生成的流式内容
  generating: boolean // 是否正在生成
  status: MindMapStatus // 状态
  showUsage: boolean // 是否展示 Token：只有 AI 生成的请求展示
  usage?: Pick<AiMindMapGenerateRespVO, 'inputTokens' | 'outputTokens' | 'totalTokens'> // 本次请求的 Token 快照
}>()

const emit = defineEmits<{
  stop: [] // 终止生成
}>()

const STATUS_TAGS: Record<string, { label: string, type: 'primary' | 'success' | 'danger' | 'warning' }> = { // 状态标签：空状态不展示
  generating: { label: '生成中', type: 'primary' },
  success: { label: '已生成', type: 'success' },
  fail: { label: '失败', type: 'danger' },
  empty: { label: '空结果', type: 'warning' },
}
const statusTag = computed(() => STATUS_TAGS[props.status || '']) // 当前状态标签
</script>
