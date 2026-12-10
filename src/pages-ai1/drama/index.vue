<!-- 我的短剧项目列表页 -->
<script lang="ts" setup>
import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { navigateBackPlus } from '@/utils'

import MyList from './modules/my-list.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const myListRef = ref<InstanceType<typeof MyList>>()
let shown = false // 是否已显示过：首次显示由列表自行加载

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 新建项目 */
function handleAdd() {
  uni.navigateTo({ url: '/pages-ai1/drama/project/index' })
}

/** 短剧市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai1/drama/market/index' })
}

/** 从项目页返回后刷新我的项目 */
onShow(() => {
  if (shown) {
    myListRef.value?.reload()
  }
  shown = true
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="AI 短剧制作"
      left-arrow placeholder safe-area-inset-top fixed
      right-text="市场"
      @click-left="handleBack"
      @click-right="handleMarket"
    />

    <!-- 我的项目 -->
    <MyList ref="myListRef" />

    <!-- 新增按钮 -->
    <wd-fab
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleAdd"
    />
  </view>
</template>
