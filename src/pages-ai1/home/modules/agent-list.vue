<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai1/agent'
import type { AiSessionRespVO } from '@/api/ai1/session'

import { formatAgentAvatarText, formatHomeRecentTime } from '@/pages-ai1/utils/format'

import { getAvatarStyle } from '../utils'

const props = defineProps<{
  agents: AiAgentRespVO[] // 常用 Agent
  loading: boolean // Agent 加载中
  lastSession?: AiSessionRespVO // 最后一条会话
}>()

const emit = defineEmits<{
  new: [] // 新建会话：不指定 Agent
  openAgent: [agentId: number] // 从 Agent 新建会话
}>()

/** 是否为上次会话使用的 Agent：常用排序以最近会话优先，只可能是第一个 */
function isLastAgent(agent: AiAgentRespVO, index: number) {
  return index === 0 && !!props.lastSession && agent.id === props.lastSession.agentId
}
</script>

<template>
  <!-- 从 Agent 新建：常用 Agent，选择后进入该 Agent 的新会话 -->
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <view class="mb-20rpx flex items-center gap-12rpx">
      <text class="shrink-0 text-30rpx text-[#333] font-semibold">从 Agent 新建</text>
      <text class="min-w-0 flex-1 truncate text-22rpx text-[#999]">选择后开始新会话</text>
      <view class="ml-auto flex shrink-0 items-center gap-4rpx text-24rpx text-[#1677ff]" @click="emit('new')">
        <wd-icon name="add" size="24rpx" color="#1677ff" />
        <text>新建会话</text>
      </view>
    </view>

    <view v-if="loading" class="py-60rpx text-center">
      <wd-loading />
    </view>
    <view v-else-if="agents.length > 0" class="flex flex-col gap-16rpx">
      <view
        v-for="(agent, index) in agents"
        :key="agent.id"
        class="flex items-center gap-16rpx border rounded-12rpx border-solid px-20rpx py-22rpx"
        :class="isLastAgent(agent, index) ? 'border-[#b3d8ff] bg-[#ecf5ff]' : 'border-[#ebeef5] bg-white'"
        @click="emit('openAgent', agent.id!)"
      >
        <view
          class="h-72rpx w-72rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full text-30rpx font-semibold"
          :style="getAvatarStyle(agent.id, agent.avatar)"
        >
          <wd-img
            v-if="agent.avatar"
            :src="agent.avatar"
            width="72rpx"
            height="72rpx"
            mode="aspectFill"
          />
          <text v-else>{{ formatAgentAvatarText(agent.name) }}</text>
        </view>
        <view class="min-w-0 flex-1">
          <view class="truncate text-28rpx text-[#333] font-medium">
            {{ agent.name }}
          </view>
          <view
            v-if="isLastAgent(agent, index)"
            class="mt-6rpx truncate text-22rpx text-[#1677ff]"
          >
            上次使用 · {{ formatHomeRecentTime(lastSession?.updateTime) }}
          </view>
          <view v-else class="mt-6rpx truncate text-22rpx text-[#999]">
            {{ agent.description || '选择后开始新会话' }}
          </view>
        </view>
        <view class="shrink-0" @click.stop>
          <wd-button
            size="small"
            type="primary"
            variant="plain"
            @click="emit('openAgent', agent.id!)"
          >
            新建
          </wd-button>
        </view>
      </view>
    </view>
    <view v-else class="py-40rpx text-center text-24rpx text-[#999] leading-38rpx">
      暂无可用的 Agent，可以去 Agent 市场看看，或创建自己的 Agent
    </view>
  </view>
</template>
