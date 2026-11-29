<template>
  <!-- AI 市场卡片：Agent、Skill、MCP、知识库等市场共用 -->
  <view class="rounded-12rpx bg-white p-24rpx shadow-sm" @click="emit('click')">
    <!-- 图标 + 名称 + 次要信息 -->
    <view class="flex items-center gap-20rpx">
      <view class="h-80rpx w-80rpx flex shrink-0 items-center justify-center overflow-hidden rounded-12rpx bg-[#e8f3ff]">
        <wd-img v-if="avatar" :src="avatar" width="80rpx" height="80rpx" mode="aspectFill" />
        <wd-icon v-else :name="icon" size="40rpx" color="#1677ff" />
      </view>
      <view class="min-w-0 flex-1">
        <view class="truncate text-30rpx text-[#333] font-semibold">
          {{ title || '-' }}
        </view>
        <view class="mt-6rpx flex items-center gap-12rpx overflow-hidden whitespace-nowrap text-22rpx text-[#999]">
          <slot name="meta" />
        </view>
      </view>
    </view>
    <!-- 简介：固定两行 -->
    <view
      class="line-clamp-2 mt-16rpx break-all text-26rpx leading-40rpx"
      :class="description ? 'text-[#666]' : 'text-[#bbb]'"
    >
      {{ description || '暂无描述' }}
    </view>
    <!-- 操作 -->
    <view v-if="$slots.actions" class="mt-16rpx flex items-center justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-16rpx" @click.stop>
      <slot name="actions" />
    </view>
  </view>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  title?: string // 名称
  description?: string // 简介
  icon?: string // 图标：没有头像时展示
  avatar?: string // 头像
}>(), {
  icon: 'apps',
})

const emit = defineEmits<{
  click: []
}>()
</script>
