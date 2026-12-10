<!-- 知识库市场页 -->
<script lang="ts" setup>
import type { AiKnowledgePageReqVO, AiKnowledgeRespVO } from '@/api/ai1/knowledge/knowledge'

import { computed, ref } from 'vue'

import { getKnowledgeMarketPage } from '@/api/ai1/knowledge/knowledge'
import MarketCard from '@/pages-ai1/components/market-card.vue'
import { useUserStore } from '@/store/user'
import { navigateBackPlus } from '@/utils'
import { formatDate } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const userStore = useUserStore()
const currentUserId = computed(() => userStore.userInfo.userId) // 当前用户编号：自己的库可跳回个人列表
const list = ref<AiKnowledgeRespVO[]>([])
const queryParams = ref<AiKnowledgePageReqVO>({})
const pagingRef = ref<ZPagingRef<AiKnowledgeRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/knowledge/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getKnowledgeMarketPage({ ...queryParams.value, pageNo, pageSize })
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
function handleQuery(data?: AiKnowledgePageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看：只读展示知识库配置，不含文档、分段 */
function handleDetail(item: AiKnowledgeRespVO) {
  uni.navigateTo({ url: `/pages-ai1/knowledge/detail/index?id=${item.id}&scene=market` })
}

/** 去个人管理 */
function handleMyKnowledge() {
  navigateBackPlus('/pages-ai1/knowledge/index')
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="知识库市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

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
      empty-view-text="暂无公开知识库"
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
          icon="folder"
          @click="handleDetail(item)"
        >
          <template #meta>
            <text class="truncate">{{ item.ownerName || '-' }}</text>
            <text>文档 {{ item.documentCount ?? 0 }}</text>
            <text>分段 {{ item.chunkCount ?? 0 }}</text>
            <text>引用 Agent {{ item.agentCount ?? 0 }}</text>
          </template>
          <template #actions>
            <text class="mr-auto text-22rpx text-[#999]">
              更新于 {{ formatDate(item.updateTime) || '-' }}
            </text>
            <wd-button size="small" variant="plain" @click="handleDetail(item)">
              查看
            </wd-button>
            <wd-button v-if="item.userId === currentUserId" size="small" type="primary" variant="plain" @click="handleMyKnowledge">
              去个人管理
            </wd-button>
          </template>
        </MarketCard>
      </view>
    </z-paging>
  </view>
</template>
