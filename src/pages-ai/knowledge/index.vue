<!-- 我的知识库列表页 -->
<script lang="ts" setup>
import type { AiKnowledgePageReqVO, AiKnowledgeRespVO } from '@/api/ai/knowledge/knowledge'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteKnowledgeMy, getKnowledgeMyPage, rebuildKnowledgeIndex } from '@/api/ai/knowledge/knowledge'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, KnowledgeRetrievalModeEnum, KnowledgeSearchIndexStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { AI_LIST_LOADING_MORE } from '@/pages-ai/utils'

import SearchForm from './modules/search-form.vue'

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const list = ref<AiKnowledgeRespVO[]>([])
const queryParams = ref<AiKnowledgePageReqVO>({})
const pagingRef = ref<ZPagingRef<AiKnowledgeRespVO>>()
const actionVisible = ref(false)
const selectedItem = ref<AiKnowledgeRespVO>() // 当前操作的知识库
let indexPollingTimer: ReturnType<typeof setTimeout> | undefined // 全文索引重建状态轮询

const actions = computed(() => {
  const item = selectedItem.value
  if (!item) {
    return []
  }
  return [
    { name: '编辑', value: 'edit' },
    {
      name: item.searchIndexStatus === KnowledgeSearchIndexStatusEnum.FAIL ? '重试全文索引' : '重建全文索引',
      value: 'rebuild',
      disabled: item.retrievalMode === KnowledgeRetrievalModeEnum.VECTOR
        || item.searchIndexStatus === KnowledgeSearchIndexStatusEnum.BUILDING,
    },
    { name: '删除', value: 'delete', color: '#f5222d' },
  ]
}) // 更多操作；向量模式、构建中不可重建全文索引

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getKnowledgeMyPage({ ...queryParams.value, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
    scheduleIndexPolling(data.list)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 有全文索引重建中的库时，每 3 秒静默刷新一次状态，直到全部结束 */
function scheduleIndexPolling(rows: AiKnowledgeRespVO[]) {
  clearTimeout(indexPollingTimer)
  indexPollingTimer = undefined
  if (rows.some(row => row.searchIndexStatus === KnowledgeSearchIndexStatusEnum.BUILDING)) {
    indexPollingTimer = setTimeout(() => pagingRef.value?.refresh(), 3000)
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

/** 打开知识库市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai/knowledge/market/index' })
}

/** 新增知识库 */
function handleForm() {
  uni.navigateTo({ url: '/pages-ai/knowledge/form/index' })
}

/** 查看知识库 */
function handleDetail(item: AiKnowledgeRespVO) {
  uni.navigateTo({ url: `/pages-ai/knowledge/detail/index?id=${item.id}&scene=my` })
}

/** 文档管理：本人始终可新增、编辑、删除文档与分段 */
function handleDocument(item: AiKnowledgeRespVO) {
  uni.navigateTo({ url: `/pages-ai/knowledge/document/index?knowledgeId=${item.id}` })
}

/** 召回测试 */
function handleRetrieval(item: AiKnowledgeRespVO) {
  uni.navigateTo({ url: `/pages-ai/knowledge/retrieval/index?knowledgeId=${item.id}` })
}

/** 打开更多操作 */
function handleMore(item: AiKnowledgeRespVO) {
  selectedItem.value = item
  actionVisible.value = true
}

/** 更多操作 */
function handleAction({ item }: { item: { value: string } }) {
  const row = selectedItem.value
  if (!row) {
    return
  }
  if (item.value === 'edit') {
    uni.navigateTo({ url: `/pages-ai/knowledge/form/index?id=${row.id}` })
  } else if (item.value === 'rebuild') {
    return handleRebuildIndex(row)
  } else if (item.value === 'delete') {
    return handleDelete(row)
  }
}

/** 重建全文索引 */
async function handleRebuildIndex(row: AiKnowledgeRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `确认重建知识库【${row.name}】的全文索引吗？后台重建期间原有索引继续可检索。` })
  } catch {
    return
  }
  await rebuildKnowledgeIndex(row.id!)
  toast.success('已开始后台重建，可在列表查看状态')
  handleRefresh()
}

/** 删除知识库 */
async function handleDelete(row: AiKnowledgeRespVO) {
  const agentTip = row.agentCount ? `被 ${row.agentCount} 个 Agent 引用，` : ''
  try {
    await dialog.confirm({ title: '提示', msg: `${agentTip}是否确认删除该知识库？` })
  } catch {
    return
  }
  await deleteKnowledgeMy(row.id!)
  toast.success('删除成功')
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  uni.$on('ai:knowledge:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  clearTimeout(indexPollingTimer)
  uni.$off('ai:knowledge:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="我的知识库" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text class="text-28rpx text-[#333]" @click="handleMarket">市场</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 知识库列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无知识库"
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
          <view class="mb-16rpx flex items-center gap-20rpx">
            <view class="h-80rpx w-80rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f3ff] text-32rpx text-[#1677ff]">
              <wd-img v-if="item.avatar" :src="item.avatar" width="80rpx" height="80rpx" mode="aspectFill" />
              <text v-else>{{ item.name?.slice(0, 1) }}</text>
            </view>
            <view class="min-w-0 flex-1">
              <view class="truncate text-32rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view class="mt-6rpx truncate text-24rpx text-[#999]">
                {{ item.embeddingModelName }}
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.COMMON_STATUS" :value="item.status" />
          </view>
          <view class="flex flex-wrap items-center gap-12rpx text-24rpx text-[#666]">
            <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE" :value="item.retrievalMode" />
            <text>全文索引：</text>
            <dict-tag
              v-if="item.retrievalMode !== KnowledgeRetrievalModeEnum.VECTOR"
              :type="DICT_TYPE.AI_KNOWLEDGE_SEARCH_INDEX_STATUS"
              :value="item.searchIndexStatus"
            />
            <text v-else>未使用</text>
          </view>
          <view class="mt-12rpx text-24rpx text-[#999]">
            文档 {{ item.documentCount ?? 0 }} · 引用 Agent {{ item.agentCount ?? 0 }} · {{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作 -->
          <view class="mt-20rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-20rpx" @click.stop>
            <wd-button size="small" variant="plain" @click="handleDocument(item)">
              文档
            </wd-button>
            <wd-button size="small" variant="plain" @click="handleRetrieval(item)">
              召回测试
            </wd-button>
            <wd-button size="small" variant="plain" @click="handleMore(item)">
              更多
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 更多操作 -->
    <wd-action-sheet
      v-model="actionVisible"
      :title="selectedItem?.name"
      :actions="actions"
      cancel-text="取消"
      @select="handleAction"
    />

    <!-- 新增按钮 -->
    <wd-fab
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
