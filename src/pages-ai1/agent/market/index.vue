<!-- Agent 市场页 -->
<script lang="ts" setup>
import type { AiAgentPageReqVO, AiAgentRespVO } from '@/api/ai1/agent'

import { ref } from 'vue'

import { getAgentMarketPage } from '@/api/ai1/agent'
import MarketCard from '@/pages-ai1/components/market-card.vue'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import SearchForm from '../components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiAgentRespVO[]>([])
const queryParams = ref<AiAgentPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiAgentRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/agent/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAgentMarketPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: AiAgentPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 开始对话 */
function handleChat(item: AiAgentRespVO) {
  uni.navigateTo({ url: `/pages-ai1/session/index?agentId=${item.id}` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="Agent 市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm :show-status="false" @search="handleQuery" @reset="handleReset" />

    <!-- 市场列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="12"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公开的 Agent"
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
          :avatar="item.avatar"
          icon="robot"
        >
          <template #meta>
            <dict-tag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="item.category ?? 0" />
          </template>
          <template #actions>
            <wd-button size="small" type="primary" variant="plain" @click="handleChat(item)">
              开始对话
            </wd-button>
          </template>
        </MarketCard>
      </view>
    </z-paging>
  </view>
</template>
