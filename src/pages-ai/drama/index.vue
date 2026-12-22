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
  uni.navigateTo({ url: '/pages-ai/drama/project/index' })
}

/** 短剧市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai/drama/market/index' })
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
    <!-- 导航栏 -->
    <wd-navbar title="AI 短剧制作" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text class="text-28rpx text-[#333]" @click="handleMarket">市场</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 我的项目：小程序组件宿主不是虚拟节点，需占满剩余高度，内部 z-paging 才有高度 -->
    <MyList ref="myListRef" class="min-h-0 flex flex-1 flex-col" />

    <!-- 新增按钮 -->
    <wd-fab
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleAdd"
    />
  </view>
</template>
