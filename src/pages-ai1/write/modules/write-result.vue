<script lang="ts" setup>
import type { AiWriteGenerateRespVO } from '@/api/ai1/write'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import TokenUsage from '@/pages-ai1/components/token-usage.vue'

defineProps<{
  writing: boolean // 是否生成中
  usage?: Pick<AiWriteGenerateRespVO, 'inputTokens' | 'outputTokens' | 'totalTokens'> // 最近一帧的 Token 快照；示例、重置时为空，不展示
}>()

const emit = defineEmits<{
  stop: [] // 终止生成
}>()

const content = defineModel<string>('content', { default: '' })
const toast = useToast()

/** 复制生成的内容 */
function handleCopy() {
  uni.setClipboardData({
    data: content.value,
    success: () => toast.success('复制成功'),
  })
}
</script>

<template>
  <!-- 预览：可编辑生成的内容 -->
  <view class="rounded-16rpx bg-white p-24rpx shadow-sm">
    <view class="mb-16rpx flex items-center justify-between">
      <view class="flex items-center gap-12rpx">
        <text class="text-30rpx text-[#222] font-semibold">预览</text>
        <wd-loading v-if="writing" size="30rpx" />
      </view>
      <view class="flex items-center gap-16rpx">
        <wd-button v-if="writing" size="small" variant="plain" @click="emit('stop')">
          终止生成
        </wd-button>
        <wd-button v-else-if="content" size="small" type="primary" variant="plain" @click="handleCopy">
          复制
        </wd-button>
      </view>
    </view>
    <view v-if="usage" class="mb-16rpx">
      <TokenUsage
        :input-tokens="usage.inputTokens"
        :output-tokens="usage.outputTokens"
        :total-tokens="usage.totalTokens"
        :pending="writing"
      />
    </view>
    <wd-textarea
      v-model="content"
      auto-height
      :maxlength="-1"
      placeholder="生成的内容……"
      custom-style="--wot-textarea-inner-min-height: 360rpx; --wot-textarea-inner-font-size: 28rpx; --wot-textarea-inner-line-height: 46rpx;"
    />
  </view>
</template>
