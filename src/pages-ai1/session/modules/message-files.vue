<script lang="ts" setup>
import type { AiSessionMessageRespVO } from '@/api/ai1/session/message'

import { openAttachment } from '@/utils/download'

defineProps<{
  attachments?: AiSessionMessageRespVO['attachments'] // 附件
}>()

/** 点击文件：H5 新窗口打开，非 H5 下载后打开 */
function handleFileClick(url?: string) {
  if (url) {
    openAttachment(url)
  }
}
</script>

<template>
  <!-- 用户消息附件：文件名标签，有访问地址时可点击打开 -->
  <view v-if="attachments?.length" class="mt-12rpx flex flex-wrap justify-end gap-12rpx">
    <view
      v-for="(item, index) in attachments"
      :key="index"
      class="max-w-480rpx flex items-center gap-8rpx rounded-12rpx bg-[#f5f5f5] px-16rpx py-10rpx text-22rpx"
      :class="item.url ? 'text-[#1677ff]' : 'text-[#666]'"
      @click="handleFileClick(item.url)"
    >
      <wd-icon name="file" size="26rpx" />
      <text class="truncate">{{ item.name }}</text>
    </view>
  </view>
</template>
