<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="语音详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <SpeechDetailContent :detail="formData">
        <template #actions>
          <wd-button class="flex-1" variant="plain" :disabled="!formData.id" @click="handleAgain">
            再次生成
          </wd-button>
        </template>
      </SpeechDetailContent>
    </scroll-view>
  </view>
</template>

<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'
import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'
import { getSpeechMy } from '@/api/ai1/speech'
import { isSpeechRunning } from '@/pages-ai1/utils/speech'
import { navigateBackPlus } from '@/utils'
import SpeechDetailContent from '../components/speech-detail-content.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const POLL_INTERVAL = 3000 // 生成中时的刷新间隔

const formData = ref<AiSpeechRespVO>({} as AiSpeechRespVO) // 详情数据
let pollTimer: ReturnType<typeof setTimeout> | undefined // 轮询定时器

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/speech/index')
}

/** 加载详情：生成中时后端会同步一次结果，继续轮询直到完成 */
async function getDetail() {
  if (!props.id) {
    return
  }
  formData.value = await getSpeechMy(Number(props.id))
  if (isSpeechRunning(formData.value)) {
    pollTimer = setTimeout(getDetail, POLL_INTERVAL)
  }
}

/** 再次生成：回到合成页并带入参数 */
function handleAgain() {
  uni.$emit('ai1:speech:again', formData.value)
  handleBack()
}

/** 初始化 */
onMounted(() => {
  getDetail()
})

/** 卸载：停止轮询 */
onUnload(() => {
  if (pollTimer) {
    clearTimeout(pollTimer)
  }
})
</script>
