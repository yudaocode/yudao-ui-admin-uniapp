<!-- 知识库文档列表页 -->
<script lang="ts" setup>
import type { AiKnowledgeDocumentPageReqVO, AiKnowledgeDocumentRespVO } from '@/api/ai/knowledge/document'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  deleteKnowledgeDocument,
  deleteKnowledgeDocumentList,
  getKnowledgeDocumentPage,
  rechunkKnowledgeDocument,
  reprocessKnowledgeDocumentList,
} from '@/api/ai/knowledge/document'
import { navigateBackPlus } from '@/utils'
import { DICT_TYPE, KnowledgeChunkStrategyEnum, KnowledgeDocumentProcessStatusEnum } from '@/utils/constants'
import { formatDateTime, formatMsDuration } from '@/utils/date'
import { formatFileSize, openAttachment } from '@/utils/download'
import {
  AI_LIST_LOADING_MORE,
  isKnowledgeDocumentProcessing,
  isKnowledgeDocumentUnfinished,
} from '@/pages-ai/utils'

import DocumentImagesPopup from './components/document-images-popup.vue'
import DocumentPreviewPopup from './components/document-preview-popup.vue'
import SearchForm from './modules/search-form.vue'

const props = defineProps<{
  knowledgeId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const list = ref<AiKnowledgeDocumentRespVO[]>([])
const queryParams = ref<Omit<AiKnowledgeDocumentPageReqVO, 'knowledgeId'>>({})
const pagingRef = ref<ZPagingRef<AiKnowledgeDocumentRespVO>>()
const selecting = ref(false) // 是否多选模式
const selectedIds = ref<number[]>([]) // 选中的文档编号
const actionVisible = ref(false)
const selectedItem = ref<AiKnowledgeDocumentRespVO>() // 当前操作的文档
const previewRef = ref<InstanceType<typeof DocumentPreviewPopup>>()
const imagesRef = ref<InstanceType<typeof DocumentImagesPopup>>()
let pollingTimer: ReturnType<typeof setTimeout> | undefined // 处理状态轮询

const actions = computed(() => {
  const item = selectedItem.value
  if (!item) {
    return []
  }
  const processing = isKnowledgeDocumentProcessing(item)
  return [
    { name: '编辑分段规则', value: 'update' },
    { name: '查看详情', value: 'detail' },
    { name: '预览原文', value: 'preview' },
    { name: '下载文档', value: 'download' },
    { name: '查看图片', value: 'images', disabled: !item.imageCount },
    { name: '重新解析', value: 'reparse', disabled: processing },
    { name: '重新分段', value: 'rechunk', disabled: processing },
    { name: '删除', value: 'delete', color: '#f5222d', disabled: processing },
  ]
}) // 更多操作；处理中的文档不能重新解析、重新分段、删除

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/knowledge/index')
}

/** 加载分页数据 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getKnowledgeDocumentPage({ ...queryParams.value, knowledgeId: props.knowledgeId, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
    clearTimeout(pollingTimer)
    if (data.list.some(isKnowledgeDocumentUnfinished)) {
      pollingTimer = setTimeout(() => pagingRef.value?.refresh(), 5000)
    }
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 刷新列表 */
function handleRefresh() {
  pagingRef.value?.reload()
}

/** 搜索列表 */
function handleQuery(data?: Omit<AiKnowledgeDocumentPageReqVO, 'knowledgeId'>) {
  queryParams.value = { ...data }
  handleRefresh()
}

/** 重置搜索条件 */
function handleReset() {
  handleQuery()
}

/** 切换多选模式 */
function toggleSelecting() {
  selecting.value = !selecting.value
  selectedIds.value = []
}

/** 点击文档：多选模式下切换选中，否则查看详情 */
function handleClickItem(item: AiKnowledgeDocumentRespVO) {
  if (!selecting.value) {
    uni.navigateTo({ url: `/pages-ai/knowledge/document/detail/index?id=${item.id}` })
    return
  }
  const index = selectedIds.value.indexOf(item.id)
  if (index >= 0) {
    selectedIds.value.splice(index, 1)
  } else {
    selectedIds.value.push(item.id)
  }
}

/** 导入文档 */
function handleForm() {
  uni.navigateTo({ url: `/pages-ai/knowledge/document/form/index?knowledgeId=${props.knowledgeId}` })
}

/** 查看分段 */
function handleChunk(item: AiKnowledgeDocumentRespVO) {
  uni.navigateTo({ url: `/pages-ai/knowledge/chunk/index?documentId=${item.id}` })
}

/** 打开更多操作 */
function handleMore(item: AiKnowledgeDocumentRespVO) {
  selectedItem.value = item
  actionVisible.value = true
}

/** 更多操作 */
function handleAction({ item }: { item: { value: string } }) {
  const row = selectedItem.value
  if (!row) {
    return
  }
  switch (item.value) {
    case 'update':
      uni.navigateTo({ url: `/pages-ai/knowledge/document/form/index?id=${row.id}&knowledgeId=${row.knowledgeId}` })
      break
    case 'detail':
      uni.navigateTo({ url: `/pages-ai/knowledge/document/detail/index?id=${row.id}` })
      break
    case 'preview':
      previewRef.value?.open(row.id)
      break
    case 'download':
      openAttachment(row.url)
      break
    case 'images':
      imagesRef.value?.open(row)
      break
    case 'reparse':
      return handleReparse(row)
    case 'rechunk':
      return handleRechunk(row)
    case 'delete':
      return handleDelete(row)
  }
}

/** 重新解析 */
async function handleReparse(row: AiKnowledgeDocumentRespVO) {
  const tip = row.processErrorMessage ? `上次失败原因：${row.processErrorMessage}。` : ''
  try {
    await dialog.confirm({
      title: '提示',
      msg: `${tip}将按知识库当前的解析设置重新读取原文，分段规则不变；分段、索引和已提取图片按新结果更新。确认重新解析【${row.name}】吗？`,
    })
  } catch {
    return
  }
  await reprocessKnowledgeDocumentList([row.id])
  toast.success('已开始重新解析')
  handleRefresh()
}

/** 重新分段 */
async function handleRechunk(row: AiKnowledgeDocumentRespVO) {
  const smartTip = row.chunkStrategy === KnowledgeChunkStrategyEnum.SMART ? '智能分段会重新调用分段模型（会产生模型费用）。' : ''
  try {
    await dialog.confirm({
      title: '提示',
      msg: `将按该文档保存的分段规则、Token 上限和分段重叠重建正文分段，原件与图片仍可预览。${smartTip}确认重新分段【${row.name}】吗？`,
    })
  } catch {
    return
  }
  await rechunkKnowledgeDocument(row.id)
  toast.success('已开始重新分段')
  handleRefresh()
}

/** 批量重新处理：处理中的文档由后端自动跳过 */
async function handleBatchReprocess() {
  try {
    await dialog.confirm({ title: '提示', msg: `确认重新处理选中的 ${selectedIds.value.length} 份文档吗？处理中的文档将自动跳过。` })
  } catch {
    return
  }
  await reprocessKnowledgeDocumentList(selectedIds.value)
  toast.success('已开始重新处理')
  toggleSelecting()
  handleRefresh()
}

/** 删除文档 */
async function handleDelete(row: AiKnowledgeDocumentRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `删除文档【${row.name}】会一并移除其分段、索引和已提取图片，是否确认？` })
  } catch {
    return
  }
  await deleteKnowledgeDocument(row.id)
  toast.success('删除成功')
  handleRefresh()
}

/** 批量删除 */
async function handleBatchDelete() {
  try {
    await dialog.confirm({ title: '提示', msg: `将删除选中的 ${selectedIds.value.length} 份文档，并一并移除其分段、索引和已提取图片，是否确认？` })
  } catch {
    return
  }
  await deleteKnowledgeDocumentList(selectedIds.value)
  toast.success('删除成功')
  toggleSelecting()
  handleRefresh()
}

/** 初始化 */
onMounted(() => {
  // 参数校验
  if (!props.knowledgeId) {
    toast.error('知识库 ID 不存在，无法查看文档列表')
    return
  }
  uni.$on('ai:knowledge-document:reload', handleRefresh)
})

/** 卸载 */
onUnload(() => {
  clearTimeout(pollingTimer)
  uni.$off('ai:knowledge-document:reload', handleRefresh)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="知识库文档" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text class="text-28rpx text-[#333]" @click="toggleSelecting">{{ selecting ? '完成' : '多选' }}</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 搜索 -->
    <SearchForm @search="handleQuery" @reset="handleReset" />

    <!-- 文档列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无文档"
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
          @click="handleClickItem(item)"
        >
          <view class="mb-12rpx flex items-start gap-16rpx">
            <view v-if="selecting" class="pt-4rpx">
              <wd-icon
                :name="selectedIds.includes(item.id) ? 'check-square-fill' : 'check-square'"
                size="40rpx"
                :color="selectedIds.includes(item.id) ? '#1677ff' : '#c8c9cc'"
              />
            </view>
            <view class="min-w-0 flex-1">
              <view class="break-all text-30rpx text-[#333] font-semibold">
                {{ item.name }}
              </view>
              <view class="mt-8rpx flex flex-wrap items-center gap-12rpx text-24rpx text-[#999]">
                <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_DOCUMENT_SOURCE" :value="item.source" />
                <text>{{ item.fileType }}</text>
                <text>{{ formatFileSize(item.fileSize) }}</text>
                <text v-if="item.pageCount != null">{{ item.pageCount }} 页</text>
              </view>
            </view>
            <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS" :value="item.processStatus" />
          </view>
          <view class="text-24rpx text-[#666]">
            分段 {{ item.chunkCount }} · 图片 {{ item.imageCount ?? 0 }} · 耗时 {{ formatMsDuration(item.processDuration) }}
          </view>
          <view
            v-if="item.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
            class="line-clamp-2 mt-8rpx break-all text-24rpx text-[#f5222d]"
          >
            失败原因：{{ item.processErrorMessage || '处理失败' }}
          </view>
          <view class="mt-8rpx text-24rpx text-[#999]">
            上传时间：{{ formatDateTime(item.createTime) }}
          </view>
          <!-- 操作 -->
          <view v-if="!selecting" class="mt-20rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-20rpx" @click.stop>
            <wd-button
              v-if="item.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
              size="small" type="warning" variant="plain"
              @click="handleReparse(item)"
            >
              重试
            </wd-button>
            <wd-button size="small" variant="plain" @click="handleChunk(item)">
              分段
            </wd-button>
            <wd-button size="small" variant="plain" @click="handleMore(item)">
              更多
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 批量操作 -->
    <view v-if="selecting" class="yd-detail-footer">
      <view class="yd-detail-footer-actions items-center">
        <text class="shrink-0 text-26rpx text-[#666]">已选 {{ selectedIds.length }} 项</text>
        <wd-button class="flex-1" variant="plain" :disabled="!selectedIds.length" @click="handleBatchReprocess">
          批量重新处理
        </wd-button>
        <wd-button class="flex-1" type="danger" :disabled="!selectedIds.length" @click="handleBatchDelete">
          批量删除
        </wd-button>
      </view>
    </view>

    <!-- 更多操作 -->
    <wd-action-sheet
      v-model="actionVisible"
      :title="selectedItem?.name"
      :actions="actions"
      cancel-text="取消"
      @select="handleAction"
    />

    <!-- 预览、图片弹窗 -->
    <DocumentPreviewPopup ref="previewRef" />
    <DocumentImagesPopup ref="imagesRef" />

    <!-- 导入按钮 -->
    <wd-fab
      v-if="!selecting"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleForm"
    />
  </view>
</template>
