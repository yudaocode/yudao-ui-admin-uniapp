<!-- 工作流管理列表页：控制台查看租户内全部工作流、版本与运行记录，可以把已公开的工作流下架 -->
<script lang="ts" setup>
import type { AiWorkflowPageReqVO, AiWorkflowRespVO } from '@/api/ai/workflow'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { getWorkflowPage } from '@/api/ai/workflow'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const list = ref<AiWorkflowRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiWorkflowRespVO>>()
const queryParams = ref<AiWorkflowPageReqVO>({})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const params = {
      ...queryParams.value,
      pageNo,
      pageSize,
    }
    const data = await getWorkflowPage(params)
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
function handleQuery(data?: AiWorkflowPageReqVO) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看工作流详情：控制台视角，版本只读，可下架 */
function handleDetail(item: AiWorkflowRespVO) {
  uni.navigateTo({
    url: `/pages-ai/workflow/detail/index?id=${item.id}&scene=manager`,
  })
}

/** 全部运行记录：控制台可查租户内全部运行 */
function handleRunRecords() {
  uni.navigateTo({ url: '/pages-ai/workflow/run/index' })
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai:workflow:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai:workflow:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="工作流管理" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text class="text-28rpx text-[#333]" @click="handleRunRecords">运行记录</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 工作流列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无 AI 工作流"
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
          @click="handleDetail(item)"
        >
          <view class="mb-16rpx flex items-start justify-between gap-16rpx">
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view class="mt-8rpx text-24rpx text-[#999]">
                {{ item.code }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="flex flex-wrap items-center gap-12rpx">
            <wd-tag v-if="item.version" type="success" variant="light">
              已发布 v{{ item.version }}
            </wd-tag>
            <wd-tag v-else variant="light">
              未发布
            </wd-tag>
            <wd-tag :type="item.publicStatus ? 'primary' : 'default'" variant="light">
              {{ item.publicStatus ? '已公开' : '未公开' }}
            </wd-tag>
            <text class="text-24rpx text-[#999]">节点 {{ item.nodeCount ?? 0 }} · 连线 {{ item.edgeCount ?? 0 }}</text>
          </view>
          <view v-if="item.remark" class="line-clamp-3 mt-12rpx text-26rpx text-[#666]">
            {{ item.remark }}
          </view>
          <view class="mt-12rpx text-24rpx text-[#666]">
            所属用户：{{ item.userNickname || item.userId }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            更新时间：{{ formatDateTime(item.updateTime) }}
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
