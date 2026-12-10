<!-- 知识库分段详情页 -->
<script lang="ts" setup>
import type { AiKnowledgeChunkRespVO } from '@/api/ai1/knowledge/chunk'

import { onShow } from '@dcloudio/uni-app'
import { ref } from 'vue'

import { getKnowledgeChunk } from '@/api/ai1/knowledge/chunk'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const detailData = ref<Partial<AiKnowledgeChunkRespVO>>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(`/pages-ai1/knowledge/chunk/index${detailData.value.documentId ? `?documentId=${detailData.value.documentId}` : ''}`)
}

/** 加载详情 */
async function getDetail() {
  if (!props.id) {
    return
  }
  detailData.value = await getKnowledgeChunk(Number(props.id))
}

/** 编辑分段 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/chunk/form/index?id=${props.id}&documentId=${detailData.value.documentId}` })
}

/** 初始化：编辑返回后刷新 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="查看分段"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
          <wd-cell-group border>
            <wd-cell title="所属文档" :value="detailData.documentName || (detailData.documentId ? `文档#${detailData.documentId}` : '-')" />
            <wd-cell title="来源">
              <dict-tag v-if="detailData.source != null" :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="detailData.source" />
              <text v-else>-</text>
            </wd-cell>
            <wd-cell title="Token 数" :value="detailData.tokens ?? '-'" />
            <wd-cell title="召回次数" :value="detailData.retrievalCount ?? 0" />
            <wd-cell title="状态">
              <dict-tag v-if="detailData.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
              <text v-else>-</text>
            </wd-cell>
          </wd-cell-group>
        </view>

        <!-- 分段内容 -->
        <view class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
            分段内容
          </view>
          <text user-select class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-40rpx">
            {{ detailData.content || '-' }}
          </text>
        </view>
      </view>
    </scroll-view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" :disabled="!detailData.id" @click="handleEdit">
          编辑
        </wd-button>
      </view>
    </view>
  </view>
</template>
