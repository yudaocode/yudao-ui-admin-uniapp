<!-- Agent 会话管理列表页 -->
<script lang="ts" setup>
import type { AiSessionRespVO } from '@/api/ai1/session'

import { nextTick, ref } from 'vue'

import { getSessionPage } from '@/api/ai1/session'
import { useAccess } from '@/hooks/useAccess'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'
import { setCurrentManagerSession } from '@/pages-ai1/utils/session'
import { navigateBackPlus } from '@/utils'
import { formatDateTime } from '@/utils/date'
import { parseId } from '@/utils/id'

import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  agentId?: string // 从 Agent 管理跳转时预选
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const initialAgentId = parseId(props.agentId) || undefined // 预选的 Agent 编号
const list = ref<AiSessionRespVO[]>([])
const pagingRef = ref<ZPagingRef<AiSessionRespVO>>()
const queryParams = ref<Record<string, any>>({ agentId: initialAgentId })
const querying = ref(false) // 查询中（防止筛选切换与分页并发）

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  if (querying.value) {
    return
  }
  querying.value = true
  try {
    const data = await getSessionPage({
      ...queryParams.value,
      pageNo,
      pageSize,
    })
    await pagingRef.value?.completeByTotal(data.list, data.total)
    await nextTick()
  } catch {
    pagingRef.value?.complete(false)?.catch?.(() => {})
  } finally {
    querying.value = false
  }
}

/** 搜索列表 */
function handleQuery(data?: Record<string, any>) {
  if (querying.value) {
    return
  }
  queryParams.value = { ...data }
  pagingRef.value?.reload()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 查看会话明细 */
function handleDetail(item: AiSessionRespVO) {
  setCurrentManagerSession(item)
  uni.navigateTo({
    url: `/pages-ai1/session/manager/detail/index?id=${item.id}&title=${encodeURIComponent(item.title || '')}`,
  })
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="Agent 会话管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm :agent-id="initialAgentId" :disabled="querying" @search="handleQuery" @reset="handleReset" />

    <!-- 会话列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无会话"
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
            <view class="min-w-0 flex-1 break-all text-30rpx text-[#333] font-semibold">
              {{ item.title || '-' }}
            </view>
            <text class="shrink-0 text-24rpx text-[#999]">#{{ item.id }}</text>
          </view>
          <view class="mt-12rpx text-26rpx text-[#666]">
            Agent：{{ item.agentName || item.agentId }}
          </view>
          <view class="mt-8rpx text-24rpx text-[#999]">
            会话模型：{{ item.modelName || 'Agent 默认模型' }} / 消息数：{{ item.messageCount ?? '-' }}
          </view>
          <view class="mt-8rpx text-24rpx text-[#999]">
            用户：{{ item.userNickname || item.userId }}
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            创建：{{ formatDateTime(item.createTime) }} / 最近活跃：{{ formatDateTime(item.updateTime) }}
          </view>
          <view
            v-if="hasAccessByCodes(['ai1:session:query'])"
            class="mt-16rpx flex justify-end border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button size="small" variant="plain" @click="handleDetail(item)">
              查看
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
