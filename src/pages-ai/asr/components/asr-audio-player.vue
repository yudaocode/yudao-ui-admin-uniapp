<template>
  <!-- 音频试听：播放、暂停 -->
  <view class="flex items-center gap-16rpx rounded-12rpx bg-[#f7f8fa] px-20rpx py-16rpx" @click="handleToggle">
    <wd-icon :name="playing ? 'pause-circle' : 'play-circle'" size="52rpx" color="#1677ff" />
    <view class="min-w-0 flex-1">
      <view class="truncate text-26rpx text-[#333]">
        {{ name || '音频' }}
      </view>
      <view class="mt-4rpx text-22rpx text-[#999]">
        {{ playing ? '播放中，点击暂停' : '点击试听' }}
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onBeforeUnmount, ref, watch } from 'vue'

const props = defineProps<{
  src: string // 音频地址：本地临时路径或远程地址
  name?: string // 音频名称
}>()

const toast = useToast()
const playing = ref(false) // 是否播放中
let audio: UniApp.InnerAudioContext | undefined // 音频播放器

/** 创建播放器：首次播放时创建 */
function ensureAudio() {
  if (audio) {
    return audio
  }
  audio = uni.createInnerAudioContext()
  audio.src = props.src
  audio.onEnded(() => (playing.value = false))
  audio.onPause(() => (playing.value = false))
  audio.onStop(() => (playing.value = false))
  audio.onError(() => {
    playing.value = false
    toast.error('音频播放失败')
  })
  return audio
}

/** 播放、暂停 */
function handleToggle() {
  const player = ensureAudio()
  if (playing.value) {
    player.pause()
    return
  }
  player.play()
  playing.value = true
}

/** 地址变化：释放旧播放器，再次点击时按新地址创建 */
watch(() => props.src, () => {
  audio?.destroy()
  audio = undefined
  playing.value = false
})

/** 卸载：释放播放器 */
onBeforeUnmount(() => {
  audio?.destroy()
  audio = undefined
})
</script>
