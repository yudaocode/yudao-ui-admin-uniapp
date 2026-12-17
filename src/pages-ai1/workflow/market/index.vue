<!-- 工作流广场页 -->
<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'

import { ref } from 'vue'

import { getWorkflowMarketPage } from '@/api/ai1/workflow'
import { useAccess } from '@/hooks/useAccess'
import MarketCard from '@/pages-ai1/components/market-card.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/utils'
import { isWorkflowRunnable } from '@/pages-ai1/workflow/utils'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import VersionRunForm from '../components/version-run-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<AiWorkflowRespVO[]>([])
const keyword = ref('') // 工作流名称关键字
const pagingRef = ref<ZPagingRef<AiWorkflowRespVO>>()
const runVisible = ref(false)
const runWorkflow = ref<AiWorkflowRespVO>() // 正式运行的工作流

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/workflow/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWorkflowMarketPage({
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

/** 正式运行：运行线上版本 */
function handleRun(item: AiWorkflowRespVO) {
  runWorkflow.value = item
  runVisible.value = true
}

/** 查看运行记录 */
function handleRecords(item: AiWorkflowRespVO) {
  uni.navigateTo({ url: `/pages-ai1/workflow/run/index?workflowId=${item.id}&name=${encodeURIComponent(item.name)}` })
}

/** 复制：进入新增页，带入线上版本的名称、备注和编排，保存后才创建 */
function handleCopy(item: AiWorkflowRespVO) {
  uni.navigateTo({ url: `/pages-ai1/workflow/form/index?copyId=${item.id}` })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar
      title="工作流广场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索 -->
    <view class="shrink-0">
      <wd-search
        v-model="keyword"
        placeholder="搜索工作流名称"
        hide-cancel
        @search="handleQuery"
        @clear="handleQuery"
      />
    </view>

    <!-- 工作流卡片列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="12"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="广场里还没有公开的工作流"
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
          :description="item.remark"
          icon="share-alt"
        >
          <template #meta>
            <wd-tag v-if="item.version" type="success" variant="light">
              v{{ item.version }}
            </wd-tag>
            <wd-tag v-else variant="light">
              未发布
            </wd-tag>
            <wd-tag v-if="item.status !== CommonStatusEnum.ENABLE" type="danger" variant="light">
              已停用
            </wd-tag>
            <text>节点 {{ item.nodeCount ?? 0 }} · 连线 {{ item.edgeCount ?? 0 }}</text>
          </template>
          <template #actions>
            <view class="mr-auto min-w-0 text-22rpx leading-32rpx">
              <view class="truncate text-[#666]">
                {{ item.userNickname }}
              </view>
              <view class="text-[#999]">
                {{ formatDateTime(item.updateTime) }}
              </view>
            </view>
            <wd-button
              v-if="hasAccessByCodes(['ai1:workflow:test'])"
              size="small"
              type="primary"
              variant="plain"
              :disabled="!isWorkflowRunnable(item)"
              @click="handleRun(item)"
            >
              运行
            </wd-button>
            <wd-button size="small" variant="plain" @click="handleRecords(item)">
              记录
            </wd-button>
            <wd-button v-if="hasAccessByCodes(['ai1:workflow:create'])" size="small" variant="plain" @click="handleCopy(item)">
              复制
            </wd-button>
          </template>
        </MarketCard>
      </view>
    </z-paging>

    <!-- 正式运行 -->
    <VersionRunForm v-model="runVisible" :workflow="runWorkflow" />
  </view>
</template>
