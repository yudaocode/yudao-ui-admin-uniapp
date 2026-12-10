<!-- 知识库文档详情页 -->
<script lang="ts" setup>
import type { AiKnowledgeDocumentRespVO } from '@/api/ai1/knowledge/document'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import {
  deleteKnowledgeDocument,
  getKnowledgeDocument,
  rechunkKnowledgeDocument,
  reprocessKnowledgeDocumentList,
} from '@/api/ai1/knowledge/document'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { openAttachment } from '@/utils/download'

import {
  formatKnowledgeDuration,
  formatKnowledgeFileSize,
  isKnowledgeDocumentProcessing,
  KnowledgeChunkStrategyEnum,
  KnowledgeDocumentProcessStatusEnum,
} from '../../constants'
import DocumentImagesPopup from '../components/document-images-popup.vue'
import DocumentPreviewPopup from '../components/document-preview-popup.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const detailData = ref<AiKnowledgeDocumentRespVO>()
const deleting = ref(false)
const actionVisible = ref(false)
const previewRef = ref<InstanceType<typeof DocumentPreviewPopup>>()
const imagesRef = ref<InstanceType<typeof DocumentImagesPopup>>()

const actions = computed(() => {
  const processing = !!detailData.value && isKnowledgeDocumentProcessing(detailData.value)
  return [
    { name: '下载文档', value: 'download' },
    { name: '重新解析', value: 'reparse', disabled: processing },
    { name: '重新分段', value: 'rechunk', disabled: processing },
    { name: '删除', value: 'delete', color: '#f5222d', disabled: processing },
  ]
}) // 更多操作；处理中的文档不能重新解析、重新分段、删除

/** 返回上一页 */
function handleBack() {
  navigateBackPlus(detailData.value ? `/pages-ai1/knowledge/document/index?knowledgeId=${detailData.value.knowledgeId}` : '/pages-ai1/knowledge/index')
}

/** 加载文档详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  detailData.value = await getKnowledgeDocument(props.id)
}

/** 预览 */
function handlePreview() {
  previewRef.value?.open(Number(props.id))
}

/** 查看图片 */
function handleImages() {
  if (detailData.value?.imageCount) {
    imagesRef.value?.open(detailData.value)
  }
}

/** 查看分段 */
function handleChunk() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/chunk/index?documentId=${props.id}` })
}

/** 编辑分段规则 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/document/form/index?id=${props.id}&knowledgeId=${detailData.value?.knowledgeId}` })
}

/** 更多操作 */
async function handleAction({ item }: { item: { value: string } }) {
  const row = detailData.value
  if (!row) {
    return
  }
  if (item.value === 'download') {
    openAttachment(row.url)
  } else if (item.value === 'reparse') {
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
    uni.$emit('ai1:knowledge-document:reload')
    await getDetail()
  } else if (item.value === 'rechunk') {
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
    uni.$emit('ai1:knowledge-document:reload')
    await getDetail()
  } else if (item.value === 'delete') {
    await handleDelete(row)
  }
}

/** 删除文档 */
async function handleDelete(row: AiKnowledgeDocumentRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `删除文档【${row.name}】会一并移除其分段、索引和已提取图片，是否确认？` })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteKnowledgeDocument(row.id)
    toast.success('删除成功')
    uni.$emit('ai1:knowledge-document:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化：编辑规则返回后刷新 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="文档详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group title="基本信息" border>
        <wd-cell title="文档名称" :value="detailData?.name || '-'" />
        <wd-cell title="来源">
          <dict-tag v-if="detailData?.source != null" :type="DICT_TYPE.AI_KNOWLEDGE_DOCUMENT_SOURCE" :value="detailData.source" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="类型" :value="detailData?.fileType || '-'" />
        <wd-cell title="大小" :value="formatKnowledgeFileSize(detailData?.fileSize)" />
        <wd-cell title="页数" :value="detailData?.pageCount ?? '-'" />
        <wd-cell title="结构元素 / 表格" :value="`${detailData?.elementCount ?? '-'} / ${detailData?.tableCount ?? '-'}`" />
        <wd-cell title="字符数 / Token" :value="`${detailData?.contentLength ?? '-'} / ${detailData?.tokens ?? '-'}`" />
        <wd-cell title="召回次数" :value="detailData?.retrievalCount ?? 0" />
        <wd-cell title="上传时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <wd-cell-group title="处理" border>
        <wd-cell title="处理状态">
          <dict-tag v-if="detailData?.processStatus != null" :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS" :value="detailData.processStatus" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="耗时" :value="formatKnowledgeDuration(detailData?.processDuration)" />
        <wd-cell
          v-if="detailData?.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL"
          title="失败原因"
          :value="detailData?.processErrorMessage || '-'"
          custom-value-class="!text-[#f5222d]"
        />
        <wd-cell title="分段数" :value="detailData?.chunkCount ?? '-'" is-link @click="handleChunk" />
        <wd-cell title="图片" :value="detailData?.imageCount ?? 0" :is-link="!!detailData?.imageCount" @click="handleImages" />
      </wd-cell-group>

      <wd-cell-group title="分段规则" border>
        <wd-cell title="分段方式">
          <dict-tag v-if="detailData?.chunkStrategy != null" :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY" :value="detailData.chunkStrategy" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell v-if="detailData?.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER" title="分隔符" :value="JSON.stringify(detailData?.delimiter ?? '')" />
        <wd-cell v-if="detailData?.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX" title="正则表达式" :value="detailData?.chunkRegex || '-'" />
        <wd-cell title="Token 上限" :value="detailData?.chunkMaxTokens ?? '-'" />
        <wd-cell title="分段重叠" :value="detailData?.chunkOverlapTokens ?? '默认'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" variant="plain" @click="handlePreview">
          预览
        </wd-button>
        <wd-button class="flex-1" type="primary" variant="plain" @click="handleChunk">
          分段
        </wd-button>
        <wd-button class="flex-1" type="warning" @click="handleEdit">
          编辑规则
        </wd-button>
        <wd-button class="flex-1" variant="plain" @click="actionVisible = true">
          更多
        </wd-button>
      </view>
    </view>

    <!-- 更多操作 -->
    <wd-action-sheet
      v-model="actionVisible"
      :actions="actions"
      cancel-text="取消"
      @select="handleAction"
    />

    <!-- 预览、图片弹窗 -->
    <DocumentPreviewPopup ref="previewRef" />
    <DocumentImagesPopup ref="imagesRef" />
  </view>
</template>
