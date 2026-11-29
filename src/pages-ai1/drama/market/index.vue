<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="短剧市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 公开成片列表：关键词、画幅、时长筛选 -->
    <PublicList @detail="openDetail" />

    <!-- 公开成片详情 -->
    <PublicDetailPopup ref="detailRef" />
  </view>
</template>

<script lang="ts" setup>
import type { DramaPublic } from '@/api/ai1/drama/project'
import { ref } from 'vue'
import { navigateBackPlus } from '@/utils'
import PublicDetailPopup from '../components/public-detail-popup.vue'
import PublicList from '../components/public-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const detailRef = ref<InstanceType<typeof PublicDetailPopup>>() // 公开成片详情弹窗引用

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 查看公开成片详情 */
function openDetail(item: DramaPublic) {
  detailRef.value?.open(item.id)
}
</script>
