<template>
  <z-paging
    ref="pagingRef"
    v-model="list"
    :fixed="false"
    class="min-h-0 flex-1"
    :default-page-size="10"
    :refresher-enabled="true"
    :inside-more="true"
    :loading-more-default-as-loading="true"
    empty-view-text="暂无语音"
    :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
    :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
    :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
    @query="queryList"
  >
    <template #top>
      <view v-if="hasRunning" class="bg-[#e8f3ff] px-24rpx py-12rpx text-22rpx text-[#1677ff]">
        有生成中的语音，自动刷新中
      </view>
    </template>
    <view class="p-24rpx">
      <view
        v-for="item in list"
        :key="item.id"
        class="mb-24rpx border-2rpx rounded-12rpx border-solid bg-white p-24rpx shadow-sm"
        :class="item.id === currentId ? 'border-[#1677ff]' : 'border-transparent'"
      >
        <view class="flex gap-20rpx" @click="emit('detail', item)">
          <!-- 播放按钮 -->
          <view
            class="h-96rpx w-96rpx flex shrink-0 items-center justify-center rounded-8rpx"
            :class="canPlaySpeech(item) ? 'bg-[#e8f3ff]' : 'bg-[#f5f5f5]'"
            @click.stop="handlePlay(item)"
          >
            <wd-loading v-if="isSpeechRunning(item)" size="40rpx" />
            <wd-icon
              v-else
              :name="item.id === currentId && playing ? 'pause-circle' : 'play-circle'"
              size="52rpx"
              :color="canPlaySpeech(item) ? '#1677ff' : '#bbb'"
            />
          </view>
          <!-- 基本信息 -->
          <view class="min-w-0 flex-1">
            <view class="flex items-center justify-between gap-12rpx">
              <text class="truncate text-26rpx text-[#999]">
                {{ getSpeechVoiceLabel(item) }} · {{ getSpeechFormatLabel(item.format) }} · {{ formatSpeechSpeed(item.speed) }}
              </text>
              <wd-tag :type="getSpeechStatusTagType(item.status)" class="shrink-0">
                {{ AiSpeechStatusLabels[item.status] || '-' }}
              </wd-tag>
            </view>
            <view class="line-clamp-2 mt-8rpx break-all text-28rpx text-[#333]">
              {{ item.inputText }}
            </view>
            <view
              v-if="item.status === AiSpeechStatusEnum.FAIL"
              class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#f5222d]"
            >
              {{ item.errorMessage || '生成失败' }}
            </view>
            <view class="mt-8rpx text-22rpx text-[#999]">
              {{ formatDateTime(item.createTime) }} · {{ item.model }}
            </view>
          </view>
        </view>

        <!-- 操作 -->
        <view class="mt-16rpx flex items-center justify-end gap-16rpx">
          <wd-button size="small" variant="plain" @click="emit('again', item)">
            再次生成
          </wd-button>
          <wd-button size="small" type="danger" variant="plain" @click="handleDelete(item)">
            删除
          </wd-button>
        </view>
      </view>
    </view>
  </z-paging>
</template>

<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { deleteSpeechMy, getSpeechMy, getSpeechMyPage } from '@/api/ai1/speech'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'
import {
  formatSpeechSpeed,
  getSpeechFormatLabel,
  getSpeechVoiceLabel,
} from '@/pages-ai1/utils/format'
import {
  AiSpeechStatusEnum,
  AiSpeechStatusLabels,
  canPlaySpeech,
  getSpeechStatusTagType,
  isSpeechRunning,
} from '@/pages-ai1/utils/speech'
import { formatDateTime } from '@/utils/date'

const emit = defineEmits<{
  detail: [item: AiSpeechRespVO] // 查看详情
  again: [item: AiSpeechRespVO] // 再次生成
}>()

const POLL_INTERVAL = 3000 // 有生成中的语音时的刷新间隔

const toast = useToast()
const dialog = useDialog()
const list = ref<AiSpeechRespVO[]>([]) // 列表数据
const pagingRef = ref<any>() // 分页组件引用
const currentId = ref<number>() // 当前播放的语音编号
const playing = ref(false) // 是否播放中
const hasRunning = computed(() => list.value.some(item => isSpeechRunning(item))) // 是否有生成中的语音
let audio: UniApp.InnerAudioContext | undefined // 音频播放器
let pollTimer: ReturnType<typeof setInterval> | undefined // 轮询定时器
let polling = false // 上一轮未结束时不再发起

/** 查询我的语音 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSpeechMyPage({ pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function reload() {
  pagingRef.value?.reload()
}

/** 获取播放器：首次播放时创建 */
function ensureAudio() {
  if (audio) {
    return audio
  }
  audio = uni.createInnerAudioContext()
  audio.onPlay(() => (playing.value = true))
  audio.onPause(() => (playing.value = false))
  audio.onStop(() => (playing.value = false))
  audio.onEnded(() => (playing.value = false))
  audio.onError(() => {
    playing.value = false
    toast.error('音频播放失败')
  })
  return audio
}

/** 播放、暂停 */
function handlePlay(item: AiSpeechRespVO) {
  if (!canPlaySpeech(item)) {
    return
  }
  const player = ensureAudio()
  if (currentId.value === item.id) {
    if (playing.value) {
      player.pause()
    } else {
      player.play()
    }
    return
  }
  player.stop()
  currentId.value = item.id
  player.src = item.audioUrl!
  player.play()
}

/** 停止播放 */
function stopPlay() {
  audio?.stop()
  currentId.value = undefined
}

/** 删除 */
async function handleDelete(item: AiSpeechRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认删除该语音？删除后不可恢复。',
    })
  } catch {
    return
  }
  await deleteSpeechMy(item.id)
  toast.success('删除成功')
  if (currentId.value === item.id) {
    stopPlay()
  }
  reload()
}

/** 轮询：逐条查询生成中的语音，后端会同步一次结果 */
async function poll() {
  if (polling || !hasRunning.value) {
    return
  }
  polling = true
  try {
    for (const running of list.value.filter(item => isSpeechRunning(item))) {
      const speech = await getSpeechMy(running.id).catch(() => undefined)
      // 已刷新的，列表中找不到，不再更新
      const index = list.value.findIndex(item => item.id === running.id)
      if (speech && index >= 0) {
        list.value[index] = speech
      }
    }
  } finally {
    polling = false
  }
}

/** 初始化：启动轮询 */
onMounted(() => {
  pollTimer = setInterval(poll, POLL_INTERVAL)
})

/** 卸载：停止轮询、释放播放器 */
onBeforeUnmount(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
  }
  audio?.destroy()
  audio = undefined
})

defineExpose({ reload, stopPlay })
</script>
