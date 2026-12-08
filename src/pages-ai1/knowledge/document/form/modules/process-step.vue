<template>
  <view class="p-24rpx">
    <view v-if="!documents.length" class="py-40rpx text-center text-26rpx text-[#999]">
      没有新增文档：重复文件已按知识库的冲突动作处理。
    </view>

    <!-- 未导入的文件（跳过、不导入） -->
    <view
      v-for="item in skippedItems"
      :key="item.name"
      class="mb-16rpx rounded-12rpx bg-white p-20rpx text-24rpx text-[#666] leading-38rpx shadow-sm"
    >
      <wd-tag :type="KnowledgeImportResultOptions[item.result]?.type" variant="light" custom-class="mr-12rpx">
        {{ KnowledgeImportResultOptions[item.result]?.label }}
      </wd-tag>
      <text class="break-all">{{ item.name }}：{{ item.message }}</text>
    </view>

    <!-- 文件处理结果 -->
    <view
      v-for="doc in documents"
      :key="doc.id"
      class="mb-16rpx border-l-8rpx border-l-[#409eff] rounded-12rpx border-l-solid bg-white p-24rpx shadow-sm"
    >
      <view class="mb-12rpx flex items-start gap-12rpx">
        <wd-icon name="file" size="34rpx" color="#409eff" />
        <text class="min-w-0 flex-1 break-all text-28rpx text-[#333]">{{ doc.name }}</text>
        <dict-tag :type="DICT_TYPE.AI_KNOWLEDGE_PROCESS_STATUS" :value="doc.processStatus" />
      </view>
      <view v-if="doc.processErrorMessage" class="mb-8rpx break-all text-24rpx text-[#f5222d]">
        {{ doc.processErrorMessage }}
      </view>
      <view class="text-24rpx text-[#666]">
        分段 {{ doc.chunkCount ?? '-' }} · 图片 {{ doc.imageCount ?? 0 }} ·
        {{ getDictLabel(DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY, doc.chunkStrategy) }} · Token 上限
        {{ doc.chunkMaxTokens ?? '-' }}
      </view>
    </view>

    <!-- 底部完成按钮 -->
    <view class="mt-32rpx">
      <wd-button
        block
        :type="allProcessComplete ? 'success' : 'primary'"
        :disabled="documents.length > 0 && !allProcessComplete"
        @click="emit('complete')"
      >
        完成
      </wd-button>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { DocumentImportForm } from './types'
import type { AiKnowledgeDocumentRespVO } from '@/api/ai1/knowledge/document'
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { getKnowledgeDocument, getKnowledgeDocumentProcessList } from '@/api/ai1/knowledge/document'
import { getDictLabel } from '@/hooks/useDict'
import { DICT_TYPE } from '@/utils/constants'
import {
  KnowledgeDocumentProcessStatusEnum,
  KnowledgeImportResultEnum,
  KnowledgeImportResultOptions,
} from '../../../constants'

const props = defineProps<{
  modelValue: DocumentImportForm // 导入表单，只读
}>()

const emit = defineEmits<{
  complete: []
}>()

const documents = ref<AiKnowledgeDocumentRespVO[]>([]) // 实际导入的文档及其处理结果
let pollingTimer: ReturnType<typeof setTimeout> | undefined // 处理进度轮询定时器
let unmounted = false // 组件是否已卸载，卸载后不再继续轮询

/** 没有被导入的文件：跳过、不导入 */
const skippedItems = computed(() => (props.modelValue.importItems || []).filter(item =>
  item.result === KnowledgeImportResultEnum.SKIP || item.result === KnowledgeImportResultEnum.CONFLICT,
))

/** 判断文件处理是否结束（完成或失败） */
function isFinished(doc: AiKnowledgeDocumentRespVO) {
  return doc.processStatus === KnowledgeDocumentProcessStatusEnum.SUCCESS
    || doc.processStatus === KnowledgeDocumentProcessStatusEnum.FAIL
}

/** 判断所有文件是否都处理结束 */
const allProcessComplete = computed(() => documents.value.every(doc => isFinished(doc)))

/** 安排下一次轮询 */
function schedulePoll(delayMs: number) {
  if (unmounted) {
    return
  }
  pollingTimer = setTimeout(pollProcess, delayMs)
}

/** 轮询文档处理进度 */
async function pollProcess() {
  const ids = documents.value.map(doc => doc.id)
  try {
    const result = await getKnowledgeDocumentProcessList(ids)
    documents.value = documents.value.map((doc) => {
      const info = (result || []).find(item => item.id === doc.id)
      return info ? { ...doc, ...info } : doc
    })
    if (!allProcessComplete.value) {
      schedulePoll(3000)
    }
  } catch (error) {
    console.error('获取处理进度失败:', error)
    schedulePoll(5000)
  }
}

/** 初始化：加载导入的文档并开始轮询 */
onMounted(async () => {
  const ids = props.modelValue.documentIds || []
  if (!ids.length) {
    return
  }
  documents.value = await Promise.all(ids.map(id => getKnowledgeDocument(id)))
  if (!allProcessComplete.value) {
    schedulePoll(2000)
  }
})

onBeforeUnmount(() => {
  unmounted = true
  clearTimeout(pollingTimer)
})
</script>
