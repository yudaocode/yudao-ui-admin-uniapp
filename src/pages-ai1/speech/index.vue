<!-- 语音生成页 -->
<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'
import type { SpeechModel } from '@/pages-ai1/utils'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getSimpleModelList } from '@/api/ai1/model/model'
import { buildSpeechModels } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { AiModelTypeEnum } from '@/utils/constants'

import SpeechCreatePanel from './modules/speech-create-panel.vue'
import SpeechList from './modules/speech-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const tabIndex = ref(0) // 当前 Tab：0 合成、1 我的语音
const createPanelRef = ref<InstanceType<typeof SpeechCreatePanel>>()
const listRef = ref<InstanceType<typeof SpeechList>>()
const modelLoading = ref(true)
const models = ref<SpeechModel[]>([]) // 已启用的语音模型：只保留支持语音合成的平台

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载语音模型 */
async function getModels() {
  modelLoading.value = true
  try {
    models.value = buildSpeechModels(await getSimpleModelList(AiModelTypeEnum.VOICE))
  } finally {
    modelLoading.value = false
  }
}

/** 提交成功：切到我的语音并刷新 */
function handleSubmitted() {
  tabIndex.value = 1
  listRef.value?.reload()
}

/** 查看详情 */
function handleDetail(item: AiSpeechRespVO) {
  uni.navigateTo({ url: `/pages-ai1/speech/detail/index?id=${item.id}` })
}

/** 再次生成：带入合成面板 */
function handleAgain(item: AiSpeechRespVO) {
  createPanelRef.value?.fill(item)
  tabIndex.value = 0
}

/** 刷新我的语音 */
function handleReload() {
  listRef.value?.reload()
}

/** 初始化 */
onMounted(() => {
  getModels()
  uni.$on('ai1:speech:again', handleAgain)
  uni.$on('ai1:speech:reload', handleReload)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:speech:again', handleAgain)
  uni.$off('ai1:speech:reload', handleReload)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="AI 语音生成"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink>
        <wd-tab title="合成" />
        <wd-tab title="我的语音" />
      </wd-tabs>
    </view>

    <!-- 合成：切换 Tab 时保留表单 -->
    <scroll-view v-show="tabIndex === 0" scroll-y class="min-h-0 flex-1">
      <SpeechCreatePanel
        ref="createPanelRef"
        :models="models"
        :model-loading="modelLoading"
        @submitted="handleSubmitted"
      />
    </scroll-view>

    <!-- 我的语音 -->
    <SpeechList
      v-show="tabIndex === 1"
      ref="listRef"
      @detail="handleDetail"
      @again="handleAgain"
    />
  </view>
</template>
