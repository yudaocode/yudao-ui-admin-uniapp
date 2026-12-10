<!-- 技能市场页 -->
<script lang="ts" setup>
import type { AiSkillRespVO } from '@/api/ai1/skill'

import { ref } from 'vue'

import { getSkillMarketPage } from '@/api/ai1/skill'
import MarketCard from '@/pages-ai1/components/market-card.vue'
import { navigateBackPlus } from '@/utils'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiSkillRespVO[]>([])
const keyword = ref('') // 技能名称关键字
const pagingRef = ref<ZPagingRef<AiSkillRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/skill/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getSkillMarketPage({
      name: keyword.value || undefined,
      pageNo,
      pageSize,
    })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索列表 */
function handleQuery() {
  pagingRef.value?.reload()
}

/** 只读查看技能文件 */
function handleView(item: AiSkillRespVO) {
  uni.navigateTo({ url: `/pages-ai1/skill/file/index?skillId=${item.id}&from=market&readonly=true` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="Skills 市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <view class="shrink-0">
      <wd-search
        v-model="keyword"
        placeholder="搜索技能名称"
        hide-cancel
        @search="handleQuery"
        @clear="handleQuery"
      />
    </view>

    <!-- 技能卡片列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="12"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无公开技能"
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
          icon="code"
          @click="handleView(item)"
        >
          <template #meta>
            <wd-tag variant="light">
              v{{ item.version }}
            </wd-tag>
            <text>{{ item.fileCount ?? 0 }} 个文件</text>
          </template>
          <template #actions>
            <wd-button size="small" type="primary" variant="plain" icon="eye" @click="handleView(item)">
              查看
            </wd-button>
          </template>
        </MarketCard>
      </view>
    </z-paging>
  </view>
</template>
