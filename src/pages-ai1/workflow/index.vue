<!-- AI 工作流列表页 -->
<script lang="ts" setup>
import type { AiWorkflowRespVO } from '@/api/ai1/workflow'

import { ref } from 'vue'

import { getWorkflowPage } from '@/api/ai1/workflow'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum } from '@/utils/constants'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import TestForm from './components/test-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const list = ref<AiWorkflowRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiWorkflowRespVO>>()
const keyword = ref('') // 流程名称
const runVisible = ref(false)
const selectedWorkflow = ref<AiWorkflowRespVO>() // 运行的工作流

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getWorkflowPage({
      name: keyword.value || undefined,
      status: CommonStatusEnum.ENABLE,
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

/** 打开运行弹窗：按保存的工作流定义运行 */
function handleRun(item: AiWorkflowRespVO) {
  selectedWorkflow.value = item
  runVisible.value = true
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="AI 工作流"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件：按流程名称 -->
    <wd-search v-model="keyword" placeholder="请输入流程名称" hide-cancel @search="handleQuery" @clear="handleQuery" />

    <!-- 启用的工作流列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无启用的工作流"
      :loading-more-custom-style="AI_LIST_LOADING_MORE.style"
      :loading-more-title-custom-style="AI_LIST_LOADING_MORE.titleStyle"
      :loading-more-no-more-line-custom-style="AI_LIST_LOADING_MORE.lineStyle"
      @query="queryList"
    >
      <view class="p-24rpx">
        <view
          v-for="item in list"
          :key="item.id"
          class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm"
        >
          <view class="flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx break-all text-24rpx text-[#999]">
                {{ item.code || '-' }}
              </view>
            </view>
            <wd-button
              v-if="hasAccessByCodes(['ai1:workflow:test'])"
              size="small"
              type="primary"
              @click="handleRun(item)"
            >
              运行
            </wd-button>
          </view>
          <view v-if="item.remark" class="line-clamp-3 mt-12rpx text-26rpx text-[#666]">
            {{ item.remark }}
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 运行工作流 -->
    <TestForm
      v-model="runVisible"
      title="运行工作流"
      :workflow-id="selectedWorkflow?.id"
      :name="selectedWorkflow?.name"
      :code="selectedWorkflow?.code"
    />
  </view>
</template>
