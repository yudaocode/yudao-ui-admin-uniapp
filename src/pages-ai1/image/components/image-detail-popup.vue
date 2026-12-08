<template>
  <!-- 作品详情弹窗：我的作品为主人视角，图片市场为公开视角 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="max-height: 86vh; border-radius: 32rpx 32rpx 0 0; background-color: #f5f5f5;"
  >
    <view class="pb-24rpx pt-24rpx">
      <view class="mb-20rpx flex items-center justify-between px-24rpx">
        <text class="text-32rpx text-[#222] font-semibold">作品详情</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <view v-if="loading" class="py-80rpx text-center">
        <wd-loading />
      </view>
      <scroll-view v-else-if="detail" scroll-y class="max-h-[74vh]">
        <ImageDetail :image="detail" :scope="scope" @open="open($event, scope)" />
      </scroll-view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiImageRespVO } from '@/api/ai1/image'
import { ref } from 'vue'
import { getImageMarketDetail, getImageMy } from '@/api/ai1/image'
import ImageDetail from './image-detail.vue'

const visible = ref(false) // 弹窗显示状态
const loading = ref(false) // 加载状态
const scope = ref('mine') // 详情的来源：mine - 我的作品；public - 图片市场
const detail = ref<AiImageRespVO>() // 详情数据

/** 打开详情 */
async function open(id: number, detailScope: string) {
  visible.value = true
  scope.value = detailScope
  detail.value = undefined
  loading.value = true
  try {
    detail.value = detailScope === 'public' ? await getImageMarketDetail(id) : await getImageMy(id)
  } catch {
    // 作品不存在或无权查看：关闭空弹窗，错误由请求层提示
    visible.value = false
  } finally {
    loading.value = false
  }
}

defineExpose({ open })
</script>
