<script lang="ts" setup>
withDefaults(defineProps<{
  title: string // 标题
  description: string // 说明
  icon: string // 图标
  count?: number // 已选数量，为 0 或为空时不展示
  switchable?: boolean // 是否带开关
}>(), {
  count: undefined,
  switchable: true,
})

const enabled = defineModel<boolean>('enabled') // 是否启用
</script>

<template>
  <!-- Agent 编排台的资源卡片：标题、已选数量、开关，卡片内容由默认插槽给出 -->
  <view class="mx-24rpx mb-20rpx overflow-hidden rounded-12rpx bg-white">
    <view class="flex items-center gap-12rpx px-24rpx pt-24rpx">
      <wd-icon :name="icon" size="36rpx" color="#1677ff" />
      <text class="truncate text-28rpx text-[#333] font-semibold">{{ title }}</text>
      <wd-tag v-if="count" type="primary" variant="light" round>
        {{ count }}
      </wd-tag>
      <view class="flex-1" />
      <wd-switch v-if="switchable" v-model="enabled" size="40rpx" />
    </view>
    <view class="px-24rpx pb-16rpx pt-8rpx text-22rpx text-[#999]">
      {{ description }}
    </view>
    <slot />
  </view>
</template>
