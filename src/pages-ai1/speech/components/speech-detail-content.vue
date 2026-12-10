<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  formatSpeechSize,
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel,
} from '@/pages-ai1/utils/format'
import {
  AiSpeechStatusEnum,
  AiSpeechStatusLabels,
  canPlaySpeech,
  downloadSpeech,
  getSpeechStatusTagType,
  isSpeechRunning,
} from '@/pages-ai1/utils/speech'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import AsrAudioPlayer from '../../asr/components/asr-audio-player.vue'

defineProps<{
  detail: AiSpeechRespVO // 语音详情：加载前为空对象
  showUser?: boolean // 是否展示用户（管理端）
}>()

const toast = useToast()

/** 复制文本 */
function copy(text?: string) {
  if (!text) {
    return
  }
  uni.setClipboardData({
    data: text,
    success: () => toast.success('复制成功'),
  })
}
</script>

<template>
  <view class="p-24rpx">
    <!-- 状态与操作 -->
    <view class="rounded-16rpx bg-white p-24rpx shadow-sm">
      <view class="flex items-center justify-between">
        <wd-tag :type="getSpeechStatusTagType(detail.status)">
          {{ AiSpeechStatusLabels[detail.status!] || '-' }}
        </wd-tag>
        <text class="text-22rpx text-[#999]">编号：{{ detail.id || '-' }}</text>
      </view>
      <view v-if="detail.status === AiSpeechStatusEnum.FAIL" class="mt-12rpx break-all text-24rpx text-[#f5222d]">
        {{ detail.errorMessage || '生成失败' }}
      </view>
      <view class="mt-20rpx">
        <AsrAudioPlayer v-if="canPlaySpeech(detail)" :src="detail.audioUrl!" :name="`speech-${detail.id}`" />
        <view v-else class="rounded-12rpx bg-[#f7f8fa] py-24rpx text-center text-24rpx text-[#999]">
          {{ isSpeechRunning(detail) ? '生成中，完成后可播放' : '暂无音频' }}
        </view>
      </view>
      <view class="mt-20rpx flex gap-16rpx">
        <!-- #ifdef H5 -->
        <wd-button class="flex-1" variant="plain" :disabled="!canPlaySpeech(detail)" @click="downloadSpeech(detail)">
          下载
        </wd-button>
        <!-- #endif -->
        <!-- #ifndef H5 -->
        <wd-button class="flex-1" variant="plain" :disabled="!canPlaySpeech(detail)" @click="copy(detail.audioUrl)">
          复制音频地址
        </wd-button>
        <!-- #endif -->
        <slot name="actions" />
      </view>
    </view>

    <!-- 基本信息 -->
    <view class="mt-24rpx overflow-hidden rounded-16rpx bg-white shadow-sm">
      <wd-cell-group border>
        <wd-cell v-if="showUser" title="用户" :value="detail.userNickname || '-'" />
        <wd-cell title="平台">
          <dict-tag v-if="detail.platform" :type="DICT_TYPE.AI_PLATFORM" :value="detail.platform" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="模型" :value="detail.model || '-'" />
        <wd-cell title="音色" :value="getSpeechVoiceLabel(detail)" />
        <wd-cell title="音频格式" :value="getSpeechFormatLabel(detail.format) || '-'" />
        <wd-cell title="语速" :value="formatSpeechSpeed(detail.speed)" />
        <wd-cell title="音频大小" :value="formatSpeechSize(detail.audioSize)" />
        <wd-cell title="创建时间" :value="formatDateTime(detail.createTime) || '-'" />
        <wd-cell title="完成时间" :value="formatDateTime(detail.finishTime) || '-'" />
      </wd-cell-group>
    </view>

    <!-- 朗读文本 -->
    <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
      <view class="mb-16rpx flex items-center justify-between">
        <text class="text-28rpx text-[#333] font-semibold">朗读文本</text>
        <text class="text-24rpx text-[#1677ff]" @click="copy(detail.inputText)">复制</text>
      </view>
      <text user-select class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-40rpx">
        {{ detail.inputText || '-' }}
      </text>
    </view>
  </view>
</template>
