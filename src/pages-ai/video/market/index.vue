<!-- 视频市场页 -->
<script lang="ts" setup>
import type { AiVideoRespVO } from '@/api/ai/video'

import { ref } from 'vue'

import { navigateBackPlus } from '@/utils'

import VideoDetailPopup from '../components/video-detail-popup.vue'
import VideoList from '../components/video-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const detailRef = ref<InstanceType<typeof VideoDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查看视频详情 */
function handleDetail(item: AiVideoRespVO) {
  detailRef.value?.open(item.id)
}

/** 做同款：回到视频创作页，由创作页查询详情后带入表单 */
function handleSame(item: AiVideoRespVO) {
  const pages = getCurrentPages()
  if (pages[pages.length - 2]?.route === 'pages-ai/video/index') {
    uni.$emit('ai1:video:same', item.id)
    return navigateBackPlus()
  }
  uni.redirectTo({ url: `/pages-ai/video/index?sameId=${item.id}` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="视频市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 公开作品列表：提示词搜索、类型筛选 -->
    <VideoList square class="min-h-0 flex flex-1 flex-col" @detail="handleDetail" @same="handleSame" />

    <!-- 详情 -->
    <VideoDetailPopup ref="detailRef" @same="handleSame" />
  </view>
</template>
