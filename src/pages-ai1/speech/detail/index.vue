<!-- 语音详情页 -->
<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getSpeechMy } from '@/api/ai1/speech'
import { isSpeechRunning } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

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

const detailData = ref<AiSpeechRespVO>({} as AiSpeechRespVO)
let pollTimer: ReturnType<typeof setTimeout> | undefined

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/speech/index')
}

/** 加载详情：生成中时后端会同步一次结果，继续轮询直到完成 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  detailData.value = await getSpeechMy(id)
  if (isSpeechRunning(detailData.value)) {
    pollTimer = setTimeout(getDetail, POLL_INTERVAL)
  }
}

/** 再次生成：回到合成页并带入参数 */
function handleAgain() {
  uni.$emit('ai1:speech:again', detailData.value)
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
      <SpeechDetailContent :detail="detailData">
        <template #actions>
          <wd-button class="flex-1" variant="plain" :disabled="!detailData.id" @click="handleAgain">
            再次生成
          </wd-button>
        </template>
      </SpeechDetailContent>
    </scroll-view>
  </view>
</template>
