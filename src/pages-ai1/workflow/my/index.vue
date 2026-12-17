<!-- 我的工作流入口：移动端「我的」列表在模块根目录，按原路径进入 -->
<script lang="ts" setup>
import { onLoad } from '@dcloudio/uni-app'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 初始化 */
onLoad(() => {
  uni.redirectTo({ url: '/pages-ai1/workflow/index' })
})
</script>

<template>
  <view class="yd-page-container" />
</template>
