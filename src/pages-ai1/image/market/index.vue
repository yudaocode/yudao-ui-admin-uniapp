<!-- 图片市场页 -->
<script lang="ts" setup>
import type { AiImageRespVO } from '@/api/ai1/image'

import { ref } from 'vue'

import { navigateBackPlus } from '@/utils'

import ImageDetailPopup from '../components/image-detail-popup.vue'
import ImageList from '../components/image-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const detailRef = ref<InstanceType<typeof ImageDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 详情 */
function handleDetail(item: AiImageRespVO) {
  detailRef.value?.open(item.id, 'public')
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="图片市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 公开作品列表 -->
    <ImageList scope="public" @detail="handleDetail" />

    <!-- 详情 -->
    <ImageDetailPopup ref="detailRef" />
  </view>
</template>
