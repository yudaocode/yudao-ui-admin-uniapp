<template>
  <!-- MCP 工具列表：只读展示，市场与预览共用 -->
  <view>
    <view v-if="!tools?.length" class="py-60rpx">
      <wd-empty icon="content" :tip="emptyText" />
    </view>
    <view
      v-for="(tool, index) in tools"
      :key="tool.name"
      class="mb-16rpx rounded-12rpx bg-[#f8f8f8] p-20rpx"
    >
      <view class="flex items-start gap-12rpx">
        <text class="shrink-0 text-24rpx text-[#999]">{{ index + 1 }}.</text>
        <text class="min-w-0 flex-1 break-all text-28rpx text-[#333] font-medium">{{ tool.name }}</text>
        <wd-tag v-if="showAllowed" :type="allowedTools?.includes(tool.name) ? 'success' : 'default'" variant="light">
          {{ allowedTools?.includes(tool.name) ? '允许' : '未允许' }}
        </wd-tag>
      </view>
      <view class="mt-8rpx break-all text-24rpx text-[#666] leading-36rpx">
        {{ tool.description || '-' }}
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiMcpTool } from '@/api/ai1/mcp'

withDefaults(defineProps<{
  tools?: AiMcpTool[] // 工具列表
  allowedTools?: string[] // 允许使用的工具名
  showAllowed?: boolean // 是否展示「允许使用」
  emptyText?: string // 无数据时的提示
}>(), {
  showAllowed: false,
  emptyText: '暂无可用工具',
})
</script>
