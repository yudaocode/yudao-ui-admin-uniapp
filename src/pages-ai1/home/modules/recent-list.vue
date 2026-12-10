<script lang="ts" setup>
import type { AiSessionRespVO } from '@/api/ai1/session'

import { formatAgentAvatarText, formatHomeRecentTime } from '@/pages-ai1/utils/format'

import { getAvatarStyle } from '../utils'

defineProps<{
  sessions: AiSessionRespVO[] // 最近会话
  total: number // 我的会话总数
  loading: boolean // 会话加载中
}>()

const emit = defineEmits<{
  new: [] // 新建会话
  more: [] // 全部会话
  openSession: [session: AiSessionRespVO] // 继续会话
}>()
</script>

<template>
  <!-- 继续会话：最近会话，最新一条高亮 -->
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <view class="mb-20rpx flex items-center gap-12rpx">
      <text class="shrink-0 text-30rpx text-[#333] font-semibold">继续会话</text>
      <text v-if="total > 0" class="min-w-0 flex-1 truncate text-22rpx text-[#999]">
        {{ total > sessions.length ? `共 ${total} 个 · 显示最近 ${sessions.length} 个` : `共 ${total} 个` }}
      </text>
      <view class="ml-auto flex shrink-0 items-center gap-4rpx text-24rpx text-[#1677ff]" @click="emit('more')">
        <text>全部会话</text>
        <wd-icon name="arrow-right" size="24rpx" color="#1677ff" />
      </view>
    </view>

    <view v-if="loading" class="py-60rpx text-center">
      <wd-loading />
    </view>
    <view v-else-if="sessions.length > 0" class="flex flex-col gap-16rpx">
      <view
        v-for="(session, index) in sessions"
        :key="session.id"
        class="border rounded-12rpx border-solid p-20rpx"
        :class="index === 0 ? 'border-[#b3d8ff] bg-[#ecf5ff]' : 'border-[#f0f0f0] bg-[#fafafa]'"
        @click="emit('openSession', session)"
      >
        <!-- 第一行：头像、标题与置顶 -->
        <view class="flex items-center gap-16rpx">
          <view
            class="h-68rpx w-68rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full text-28rpx font-semibold"
            :style="getAvatarStyle(session.agentId, session.agentAvatar)"
          >
            <wd-img
              v-if="session.agentAvatar"
              :src="session.agentAvatar"
              width="68rpx"
              height="68rpx"
              mode="aspectFill"
            />
            <text v-else>{{ formatAgentAvatarText(session.agentName) }}</text>
          </view>
          <view class="min-w-0 flex-1">
            <view class="flex items-center gap-12rpx">
              <text class="min-w-0 flex-1 truncate text-28rpx text-[#333] font-medium">
                {{ session.title }}
              </text>
              <view v-if="session.pinned" class="shrink-0">
                <wd-tag type="warning" variant="light">
                  置顶
                </wd-tag>
              </view>
            </view>
            <view class="mt-6rpx truncate text-22rpx text-[#999]">
              {{ session.agentName || '该 Agent 已不存在' }}
            </view>
          </view>
        </view>
        <!-- 第二行：时间、上次标记与继续按钮 -->
        <view class="mt-14rpx flex items-center gap-12rpx" @click.stop>
          <text class="text-22rpx text-[#999]">
            {{ formatHomeRecentTime(session.updateTime) }}
          </text>
          <wd-tag v-if="index === 0" type="primary" variant="plain">
            上次
          </wd-tag>
          <view class="ml-auto shrink-0">
            <wd-button
              v-if="index === 0"
              size="small"
              type="primary"
              @click="emit('openSession', session)"
            >
              继续
            </wd-button>
            <wd-button
              v-else
              size="small"
              type="primary"
              variant="plain"
              @click="emit('openSession', session)"
            >
              继续
            </wd-button>
          </view>
        </view>
      </view>
    </view>
    <view v-else class="py-48rpx text-center">
      <view class="mb-24rpx text-26rpx text-[#999]">
        还没有会话记录
      </view>
      <wd-button size="small" type="primary" @click="emit('new')">
        新建会话
      </wd-button>
    </view>
  </view>
</template>
