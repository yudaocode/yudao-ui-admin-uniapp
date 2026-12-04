<template>
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <!-- 基本信息 -->
    <view class="flex gap-20rpx">
      <view class="shrink-0">
        <wd-img
          v-if="coverUrl"
          :src="coverUrl"
          :width="64"
          :height="48"
          radius="8"
          mode="aspectFill"
        />
        <view v-else class="h-96rpx w-96rpx flex items-center justify-center rounded-12rpx bg-[#f0f5ff]">
          <wd-icon :name="icon" size="48rpx" color="#1677ff" />
        </view>
      </view>
      <view class="min-w-0 flex-1">
        <view class="truncate text-30rpx text-[#333] font-semibold">
          {{ title }}
        </view>
        <view class="mt-6rpx flex items-center gap-12rpx">
          <view class="min-w-0 flex-1 truncate text-24rpx text-[#999]">
            {{ code }}
          </view>
          <view class="flex shrink-0 items-center gap-8rpx">
            <slot name="tags" />
          </view>
        </view>
        <view class="mt-6rpx text-24rpx text-[#666] leading-36rpx">
          <slot />
        </view>
      </view>
    </view>

    <!-- 操作区：由父页面按权限放按钮 -->
    <view class="mt-20rpx flex items-center justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-20rpx">
      <slot name="actions" />
    </view>
  </view>
</template>

<script lang="ts" setup>
defineProps<{
  title: string // 名称
  code?: string // 编码
  icon: string // 没有封面图时显示的图标
  coverUrl?: string // 封面图地址
}>()
</script>
