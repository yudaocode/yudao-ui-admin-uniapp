<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="知识库分段"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 所属文档 -->
    <view class="flex items-center gap-12rpx bg-white px-24rpx pt-16rpx text-24rpx text-[#666]">
      <text class="shrink-0">所属文档</text>
      <wd-tag type="default" variant="light" custom-class="min-w-0 truncate">
        {{ documentName || `文档#${documentId || '-'}` }}
      </wd-tag>
    </view>

    <!-- 搜索组件 -->
    <SearchForm :chunk-id="initialChunkId" @search="handleQuery" @reset="handleReset" />

    <!-- 分段列表 -->
    <z-paging
      ref="pagingRef"
      v-model="list"
      :fixed="false"
      class="min-h-0 flex-1"
      :auto="false"
      :default-page-size="10"
      :refresher-enabled="true"
      :inside-more="true"
      :loading-more-default-as-loading="true"
      empty-view-text="暂无分段"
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
          @click="handleView(item)"
        >
          <view class="mb-12rpx flex items-center gap-12rpx">
            <text class="text-28rpx text-[#333] font-semibold">{{ item.sort != null ? `#${item.sort}` : '-' }}</text>
            <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="item.source" />
            <view class="flex-1" />
            <view class="flex items-center gap-8rpx" @click.stop>
              <text class="text-24rpx text-[#999]">启用</text>
              <wd-switch
                :model-value="item.status"
                :active-value="CommonStatusEnum.ENABLE"
                :inactive-value="CommonStatusEnum.DISABLE"
                size="40rpx"
                @change="handleStatusChange(item, $event)"
              />
            </view>
          </view>
          <view class="line-clamp-4 whitespace-pre-wrap break-all text-26rpx text-[#333] leading-42rpx">
            {{ item.content }}
          </view>
          <view class="mt-12rpx text-24rpx text-[#999]">
            Tokens {{ item.tokens ?? '-' }} · 召回次数 {{ item.retrievalCount ?? 0 }} · 编号 {{ item.id }}
          </view>
          <!-- 操作 -->
          <view class="mt-20rpx flex justify-end gap-16rpx border-t border-t-[#f0f0f0] border-t-solid pt-20rpx" @click.stop>
            <wd-button size="small" variant="plain" @click="handleView(item)">
              查看
            </wd-button>
            <wd-button
              size="small" variant="plain"
              :disabled="item.source === KnowledgeChunkSourceEnum.IMAGE"
              @click="handleEdit(item)"
            >
              编辑
            </wd-button>
            <wd-button size="small" type="danger" variant="plain" @click="handleDelete(item)">
              删除
            </wd-button>
          </view>
        </view>
      </view>
    </z-paging>

    <!-- 新增按钮 -->
    <wd-fab
      v-if="documentId"
      position="right-bottom"
      type="primary"
      :expandable="false"
      @click="handleCreate"
    />
  </view>
</template>

<script lang="ts" setup>
import type { AiKnowledgeChunkRespVO } from '@/api/ai1/knowledge/chunk'
import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'
import { deleteKnowledgeChunk, getKnowledgeChunkPage, updateKnowledgeChunkStatus } from '@/api/ai1/knowledge/chunk'
import { getKnowledgeDocument } from '@/api/ai1/knowledge/document'
import { navigateBackPlus } from '@/utils'
import { CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { KnowledgeChunkSourceEnum } from '../constants'
import SearchForm from './modules/search-form.vue'
import { AI_LIST_LOADING_MORE } from '@/pages-ai1/components/constants'

const props = defineProps<{
  documentId?: number | any // 所属文档编号
  chunkId?: number | any // 定位的分段编号：来自召回测试等页面
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const documentId = props.documentId ? parseId(props.documentId) : undefined // 所属文档编号
const initialChunkId = props.chunkId ? parseId(props.chunkId) : undefined // 初始定位的分段编号
const list = ref<AiKnowledgeChunkRespVO[]>([]) // 列表数据
const queryParams = ref<Record<string, any>>({ id: initialChunkId }) // 查询参数
const pagingRef = ref<any>() // 分页组件引用
const documentName = ref('') // 所属文档名称
const knowledgeId = ref<number>() // 所属知识库编号，用于返回

/** 返回文档列表 */
function handleBack() {
  navigateBackPlus(`/pages-ai1/knowledge/document/index${knowledgeId.value ? `?knowledgeId=${knowledgeId.value}` : ''}`)
}

/** 查询分段列表 */
async function queryList(pageNo: number, pageSize: number) {
  try {
    const data = await getKnowledgeChunkPage({ ...queryParams.value, documentId, pageNo, pageSize })
    pagingRef.value?.completeByTotal(data.list, data.total)
  } catch {
    pagingRef.value?.complete(false)
  }
}

/** 搜索按钮操作 */
function handleQuery(data?: Record<string, any>) {
  queryParams.value = { ...data }
  reload()
}

/** 重置按钮操作 */
function handleReset() {
  handleQuery()
}

/** 重新加载 */
function reload() {
  pagingRef.value?.reload()
}

/** 查看分段 */
function handleView(item: AiKnowledgeChunkRespVO) {
  uni.navigateTo({ url: `/pages-ai1/knowledge/chunk/detail/index?id=${item.id}` })
}

/** 新增分段 */
function handleCreate() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/chunk/form/index?documentId=${documentId}` })
}

/** 编辑分段 */
function handleEdit(item: AiKnowledgeChunkRespVO) {
  uni.navigateTo({ url: `/pages-ai1/knowledge/chunk/form/index?id=${item.id}&documentId=${item.documentId}` })
}

/** 删除分段 */
async function handleDelete(item: AiKnowledgeChunkRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: '是否确认删除该分段？' })
  } catch {
    return
  }
  await deleteKnowledgeChunk(item.id)
  toast.success('删除成功')
  reload()
}

/** 修改状态：开关受控于列表数据，确认并保存成功后刷新列表；取消或失败时开关保持原状 */
async function handleStatusChange(item: AiKnowledgeChunkRespVO, { value }: { value: number | string | boolean }) {
  const status = value as number
  // 状态未变化，或原状态非法（开关初始化时会回落为停用并触发 change）时忽略
  if (status === item.status || (item.status !== CommonStatusEnum.ENABLE && item.status !== CommonStatusEnum.DISABLE)) {
    return
  }
  const text = status === CommonStatusEnum.ENABLE ? '启用' : '停用'
  try {
    await dialog.confirm({ title: '提示', msg: `确认要"${text}"该分段吗?停用的分段不参与召回。` })
  } catch {
    return
  }
  await updateKnowledgeChunkStatus({ id: item.id, status })
  toast.success('修改成功')
  reload()
}

/** 初始化 */
onMounted(async () => {
  // 参数校验
  if (!documentId) {
    toast.error('文档 ID 不存在，无法查看分段列表')
    return
  }
  uni.$on('ai1:knowledge-chunk:reload', reload)
  // 获得所属文档：用于展示文档名称、返回文档列表
  try {
    const document = await getKnowledgeDocument(documentId)
    documentName.value = document.name
    knowledgeId.value = document.knowledgeId
  } catch {}
  reload()
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:knowledge-chunk:reload', reload)
})
</script>
