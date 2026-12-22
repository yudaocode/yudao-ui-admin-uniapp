<!-- 输入框内的问号说明：桌面端悬停展示，移动端点击展示 -->
<script lang="ts" setup>
import { ref } from 'vue'

defineProps<{ content: string }>()

const visible = ref(false)
const canHover = ref(false)
// #ifdef H5
canHover.value = window.matchMedia('(hover: hover)').matches
// #endif

/** 处理鼠标移入、移出：触屏会模拟鼠标事件，需要忽略 */
function handleHover(value: boolean) {
  if (canHover.value) {
    visible.value = value
  }
}
</script>

<template>
  <wd-tooltip v-model="visible" placement="top-end" :content="content" :disabled="canHover">
    <template #content>
      <view class="box-border w-480rpx p-20rpx text-left text-26rpx text-[#666] leading-40rpx">
        {{ content }}
      </view>
    </template>
    <view class="flex items-center" @mouseenter="handleHover(true)" @mouseleave="handleHover(false)">
      <wd-icon name="question-circle" size="32rpx" color="#999" />
    </view>
  </wd-tooltip>
</template>
