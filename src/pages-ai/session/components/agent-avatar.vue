<template>
  <!-- Agent 头像：没有头像时展示机器人图标 -->
  <view
    class="flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e6f4ff]"
    :style="{ width: size, height: size }"
  >
    <wd-img v-if="avatar" :src="avatar" :width="size" :height="size" mode="aspectFill" />
    <wd-icon v-else name="robot" :size="`calc(${size} / 2)`" color="#1677ff" />
  </view>
</template>

<script lang="ts" setup>
withDefaults(defineProps<{
  avatar?: string // 头像地址
  size?: string // 尺寸
}>(), {
  size: '64rpx',
})
</script>
