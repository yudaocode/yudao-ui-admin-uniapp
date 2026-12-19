<script lang="ts" setup>
import type { AiSessionMessageAnswerReqVO, SessionMessageAsk, SessionMessagePart } from '@/api/ai/session/message'
import type { AiSessionMessageItem, SessionSourceType } from '@/pages-ai/utils'

import { computed } from 'vue'

import {
  formatTokenCount,
  getSessionKnowledgeLabel,
  getSessionMessageText,
  getSessionWebPages,
  isSessionSummaryMessage,
} from '@/pages-ai/utils'
import { AiSessionMessagePartTypeEnum, AiSessionMessageRoleEnum, AiSessionMessageStatusEnum, AiSessionSourceTypeEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import MessageFiles from './message-files.vue'
import MessageParts from './message-parts.vue'
import MessageSummary from './message-summary.vue'

const props = defineProps<{
  item: AiSessionMessageItem // 消息
  sourceReady?: boolean // 来源是否可以展示：本轮已结束，且终态已确认
  canRegenerate?: boolean // 是否可重新生成
  canEdit?: boolean // 是否可编辑后重发
  toolConfirmable?: boolean // 提问、待确认的工具调用是否可以在这里回答、允许、拒绝：只有会话里最新一条已结束的回复可以
  toolConfirmExpired?: boolean // 提问、待确认的工具调用是否已失效：所在回复已停止、失败，或之后已有新消息
  confirmingPartId?: string // 正在提交确认的片段编号
  answering?: boolean // 是否正在提交本条消息里提问的回答
  compacting?: boolean // 是否正在整理上下文
}>()

const emit = defineEmits<{
  copy: [message: AiSessionMessageItem] // 复制正文
  regenerate: [message: AiSessionMessageItem] // 重新生成
  editResend: [message: AiSessionMessageItem] // 编辑后重发
  toggleSource: [message: AiSessionMessageItem, type: SessionSourceType] // 查看来源
  confirmTool: [message: AiSessionMessageItem, part: SessionMessagePart, approved: boolean] // 允许、拒绝待确认的工具调用
  answer: [message: AiSessionMessageItem, ask: SessionMessageAsk, answers: AiSessionMessageAnswerReqVO['answers']] // 回答提问
}>()

const isUser = computed(() => props.item.role === AiSessionMessageRoleEnum.USER)
const isSummary = computed(() => isSessionSummaryMessage(props.item))
const webPageCount = computed(() => getSessionWebPages(props.item.webSearchPages).length) // 去重后的网页数量
const knowledgeLabel = computed(() => getSessionKnowledgeLabel(props.item.chunks))
const hasVisiblePart = computed(() => props.item.parts?.some(part => part.type === AiSessionMessagePartTypeEnum.TOOL || !!part.text)) // 是否已有可见内容
</script>

<template>
  <!-- 上下文摘要：折叠卡，按真实的消息顺序排在触发它的那一轮回复之后；不带操作、时间与用量 -->
  <view v-if="isSummary" class="mb-24rpx">
    <MessageSummary :text="getSessionMessageText(item)" />
  </view>
  <!-- 单条会话消息 -->
  <view v-else class="mb-24rpx flex flex-col" :class="isUser ? 'items-end' : 'items-start'">
    <!-- 用户消息：右侧气泡，附件在气泡下方 -->
    <template v-if="isUser">
      <view class="max-w-[85%] whitespace-pre-wrap break-all rounded-[32rpx_32rpx_8rpx_32rpx] bg-[#e6f4ff] px-26rpx py-18rpx text-28rpx text-[#333] leading-46rpx">
        {{ getSessionMessageText(item) }}
      </view>
      <MessageFiles :attachments="item.attachments" />
    </template>
    <!-- 助手消息：依次是过程与正文、引用、状态提示 -->
    <view v-else class="w-full">
      <MessageParts
        :parts="item.parts"
        :generating="item.status === AiSessionMessageStatusEnum.GENERATING"
        :tool-confirmable="toolConfirmable"
        :tool-confirm-expired="toolConfirmExpired"
        :confirming-part-id="confirmingPartId"
        :answering="answering"
        @confirm-tool="(part, approved) => emit('confirmTool', item, part, approved)"
        @answer="(ask, answers) => emit('answer', item, ask, answers)"
      />
      <!-- 整理上下文：对话较长时服务端压缩历史，结束后继续回复 -->
      <view
        v-if="compacting && item.status === AiSessionMessageStatusEnum.GENERATING"
        class="flex items-center gap-8rpx text-24rpx text-[#999] leading-42rpx"
      >
        <wd-loading size="24rpx" />
        <text>正在整理上下文…</text>
      </view>
      <!-- 等待首个片段 -->
      <view
        v-if="!hasVisiblePart && !compacting && item.status === AiSessionMessageStatusEnum.GENERATING && !item.interrupted"
        class="flex items-center gap-8rpx text-26rpx text-[#999] leading-46rpx"
      >
        <text>思考中</text>
        <view class="ai-typing">
          <text class="ai-typing-dot" />
          <text class="ai-typing-dot ai-typing-dot-second" />
          <text class="ai-typing-dot ai-typing-dot-third" />
        </view>
      </view>
      <!-- 来源入口：本轮回复结束并确认终态后才出现 -->
      <view v-if="sourceReady && (webPageCount > 0 || knowledgeLabel)" class="mt-16rpx flex flex-wrap items-center gap-12rpx">
        <view
          v-if="webPageCount > 0"
          class="flex items-center gap-6rpx rounded-full bg-[#f5f5f5] px-18rpx py-8rpx text-22rpx text-[#666]"
          @click="emit('toggleSource', item, AiSessionSourceTypeEnum.WEB)"
        >
          <wd-icon name="link" size="24rpx" />
          <text>{{ webPageCount }} 个网页</text>
        </view>
        <view
          v-if="knowledgeLabel"
          class="flex items-center gap-6rpx rounded-full bg-[#f5f5f5] px-18rpx py-8rpx text-22rpx text-[#666]"
          @click="emit('toggleSource', item, AiSessionSourceTypeEnum.KNOWLEDGE)"
        >
          <wd-icon name="book" size="24rpx" />
          <text>{{ knowledgeLabel }}</text>
        </view>
      </view>
      <!-- 生成失败 -->
      <view v-if="item.status === AiSessionMessageStatusEnum.FAILED" class="session-notice mt-12rpx bg-[#fff1f0] text-[#f5222d]">
        <wd-icon name="exclamation-circle" size="24rpx" />
        <text>{{ item.errorMessage || '生成失败，请稍后重试' }}</text>
      </view>
      <!-- 已停止 -->
      <view v-else-if="item.status === AiSessionMessageStatusEnum.STOPPED" class="session-notice mt-12rpx bg-[#f5f5f5] text-[#999]">
        <wd-icon name="info-circle" size="24rpx" />
        <text>本条回复已被终止</text>
      </view>
      <!-- 已中断 -->
      <view v-else-if="item.interrupted && item.status === AiSessionMessageStatusEnum.GENERATING" class="session-notice mt-12rpx bg-[#f5f5f5] text-[#999]">
        <wd-icon name="info-circle" size="24rpx" />
        <text>已停止接收，服务端可能仍在生成，重新打开该会话可继续查看</text>
      </view>
    </view>
    <!-- 次要信息：操作、时间、模型与用量 -->
    <view class="mt-8rpx flex flex-wrap items-center gap-x-20rpx gap-y-4rpx text-22rpx text-[#bbb]" :class="isUser ? 'flex-row-reverse' : ''">
      <view class="flex items-center gap-24rpx">
        <wd-icon v-if="getSessionMessageText(item)" name="copy" size="30rpx" color="#999" @click="emit('copy', item)" />
        <!-- 重新生成：仅最新一条已结束的助手回复；追加新一轮 -->
        <wd-icon v-if="canRegenerate" name="refresh" size="30rpx" color="#999" @click="emit('regenerate', item)" />
        <!-- 编辑后重发：仅最新一条用户消息；内容回填输入框，发送后追加新一轮 -->
        <wd-icon v-if="canEdit" name="edit" size="30rpx" color="#999" @click="emit('editResend', item)" />
      </view>
      <text>{{ formatDateTime(item.createTime) }}</text>
      <template v-if="!isUser">
        <text v-if="item.model">{{ item.model }}</text>
        <text v-if="item.totalTokens">
          输入 {{ formatTokenCount(item.inputTokens) }} · 输出 {{ formatTokenCount(item.outputTokens) }} · 合计 {{ formatTokenCount(item.totalTokens) }} Token
        </text>
      </template>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.session-notice {
  display: inline-flex;
  gap: 8rpx;
  align-items: center;
  max-width: 100%;
  padding: 8rpx 20rpx;
  font-size: 22rpx;
  line-height: 1.6;
  border-radius: 12rpx;
}

.ai-typing {
  display: flex;
  gap: 6rpx;
  align-items: center;

  &-dot {
    width: 8rpx;
    height: 8rpx;
    border-radius: 50%;
    background: #999;
    animation: ai-typing-bounce 1.2s infinite ease-in-out;
  }

  &-dot-second {
    animation-delay: 0.2s;
  }

  &-dot-third {
    animation-delay: 0.4s;
  }
}

@keyframes ai-typing-bounce {
  0%,
  60%,
  100% {
    opacity: 0.25;
    transform: translateY(0);
  }

  30% {
    opacity: 1;
    transform: translateY(-8rpx);
  }
}
</style>
