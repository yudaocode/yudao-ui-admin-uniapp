<!-- Agent 管理列表页 -->
<script lang="ts" setup>
import type { AiAgentPageReqVO, AiAgentRespVO } from '@/api/ai1/agent'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'

import { getAgentPage, updateAgentPublicStatus } from '@/api/ai1/agent'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

import SearchForm from '../components/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const list = ref<AiAgentRespVO[]>([])
const queryParams = ref<AiAgentPageReqVO>({})
const pagingRef = ref<ZPagingRef<AiAgentRespVO>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getAgentPage({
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

/** 是否启用了任一能力 */
function hasAbility(item: AiAgentRespVO) {
  return item.skillEnabled || item.mcpEnabled || item.knowledgeEnabled || item.webSearchEnabled || item.memoryEnabled
}

/** 上架或下架 Agent 市场 */
async function handlePublicStatus(item: AiAgentRespVO) {
  const publicStatus = !item.publicStatus
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要将 Agent「${item.name}」设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    })
  } catch {
    return
  }
  await updateAgentPublicStatus(item.id!, publicStatus)
  toast.success('操作成功')
  handleRefresh()
}
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="Agent 配置管理"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 搜索组件 -->
    <SearchForm show-public-status @search="handleQuery" @reset="handleReset" />

    <!-- Agent 列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无 Agent"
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
          <view class="mb-16rpx flex items-start gap-20rpx">
            <view class="h-80rpx w-80rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f3ff]">
              <wd-img v-if="item.avatar" :src="item.avatar" width="80rpx" height="80rpx" mode="aspectFill" />
              <wd-icon v-else name="robot" size="40rpx" color="#1677ff" />
            </view>
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name || '-' }}
              </view>
              <view class="mt-8rpx truncate text-24rpx text-[#999]">
                {{ item.providerName || '-' }} / {{ item.modelName || '-' }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <!-- 分类、创建者、公开状态 -->
          <view class="flex flex-wrap items-center gap-12rpx">
            <dict-tag :type="DICT_TYPE.AI_AGENT_CATEGORY" :value="item.category" />
            <wd-tag :type="item.userId ? 'warning' : 'primary'" variant="light">
              {{ item.userId ? '用户' : '管理后台' }}
            </wd-tag>
            <wd-tag :type="item.publicStatus ? 'success' : 'default'" variant="light">
              {{ item.publicStatus ? '已公开' : '未公开' }}
            </wd-tag>
          </view>
          <!-- 能力 -->
          <view class="mt-12rpx flex flex-wrap items-center gap-12rpx text-24rpx text-[#666]">
            <text>能力：</text>
            <wd-tag v-if="item.skillEnabled" variant="plain">
              SKILL
            </wd-tag>
            <wd-tag v-if="item.mcpEnabled" variant="plain">
              MCP
            </wd-tag>
            <wd-tag v-if="item.knowledgeEnabled" variant="plain">
              知识库
            </wd-tag>
            <wd-tag v-if="item.webSearchEnabled" variant="plain">
              联网
            </wd-tag>
            <wd-tag v-if="item.memoryEnabled" variant="plain">
              记忆
            </wd-tag>
            <text v-if="!hasAbility(item)">-</text>
          </view>
          <view class="mt-12rpx text-24rpx text-[#999]">
            创建时间：{{ formatDateTime(item.createTime) || '-' }}
          </view>
          <!-- 卡片操作 -->
          <view
            v-if="hasAccessByCodes(['ai1:agent:update'])"
            class="mt-16rpx flex justify-end border-t border-t-[#f0f0f0] border-t-solid pt-16rpx"
          >
            <wd-button size="small" variant="plain" :type="item.publicStatus ? 'warning' : 'success'" @click="handlePublicStatus(item)">
              {{ item.publicStatus ? '不公开' : '公开' }}
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>
  </view>
</template>
