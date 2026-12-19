<script lang="ts" setup>
import { ref } from 'vue'

defineProps<{
  text?: string // 摘要正文
}>()

const expanded = ref(false) // 是否展开，默认折叠
</script>

<template>
  <!-- 上下文摘要：较早的对话整理成的摘要；默认折叠，展开、收起只影响显示 -->
  <view class="w-full overflow-hidden border border-[#eee] rounded-16rpx border-solid bg-[#fafafa]">
    <view class="flex items-center gap-8rpx px-24rpx py-16rpx text-24rpx text-[#666]" @click="expanded = !expanded">
      <wd-icon name="arrow-right" size="22rpx" color="#999" :custom-class="expanded ? 'rotate-90 transition-transform' : 'transition-transform'" />
      <text>上下文摘要</text>
      <text class="ml-auto text-22rpx text-[#1677ff]">{{ expanded ? '收起' : '展开' }}</text>
    </view>
    <view
      v-if="expanded"
      class="whitespace-pre-wrap break-all border-0 border-t border-t-[#eee] border-solid px-24rpx py-18rpx text-24rpx text-[#666] leading-40rpx"
    >
      {{ text }}
    </view>
  </view>
</template>
