<!-- 工具市场页 -->
<script lang="ts" setup>
import type { AiToolRespVO } from '@/api/ai1/tool'

import { ref } from 'vue'

import { getToolMarketPage } from '@/api/ai1/tool'
import MarketCard from '@/pages-ai1/components/market-card.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'

import ToolPreviewPopup from '../components/tool-preview-popup.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiToolRespVO[]>([])
const keyword = ref('') // 工具名称关键字
const pagingRef = ref<ZPagingRef<AiToolRespVO>>()
const previewVisible = ref(false)
const previewTool = ref<AiToolRespVO>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/tool/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getToolMarketPage({
      name: keyword.value || undefined,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery() {
  pagingRef.value?.reload()
}

/** 查看详情：市场接口只返回公开字段，不含脚本代码 */
function handlePreview(item: AiToolRespVO) {
  previewTool.value = item
  previewVisible.value = true
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="工具市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <view class="shrink-0">
      <wd-search
        v-model="keyword"
        placeholder="搜索工具名称"
        hide-cancel
        @search="handleQuery"
        @clear="handleQuery"
      />
    </view>

    <!-- 卡片列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="12"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公开的工具"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <MarketCard
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx block"
          :title="item.name"
          :description="item.description"
          icon="tool"
          @click="handlePreview(item)"
        >
          <template #meta>
            <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="item.type" />
            <text class="truncate">{{ item.code }}</text>
            <text v-if="item.version">v{{ item.version }}</text>
          </template>
          <template #actions>
            <wd-button size="small" type="primary" variant="plain" icon="eye" @click="handlePreview(item)">
              查看详情
            </wd-button>
          </template>
        </MarketCard>
      </view>
    </z-paging>

    <!-- 只读预览 -->
    <ToolPreviewPopup v-model="previewVisible" :tool="previewTool" />
  </view>
</template>
