<template>
  <wd-popup
    v-model="visible"
    position="bottom"
    closable
    root-portal
    custom-style="height: 85vh; border-radius: 24rpx 24rpx 0 0;"
  >
    <view class="h-full flex flex-col overflow-hidden">
      <!-- 标题 -->
      <view class="shrink-0 truncate px-32rpx pb-12rpx pr-80rpx pt-32rpx text-30rpx text-[#333] font-semibold">
        文档预览 · {{ doc?.name || '' }}
      </view>
      <!-- 页签 -->
      <view class="shrink-0">
        <wd-tabs v-model="activeTab" shrink @change="handleTabChange">
          <wd-tab title="原文" :name="AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL" />
          <wd-tab title="Markdown" :name="AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN" />
          <wd-tab title="解析摘要" :name="AiKnowledgeDocumentPreviewTypeEnum.SUMMARY" />
        </wd-tabs>
      </view>

      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="p-24rpx">
          <view v-if="loading" class="py-80rpx text-center text-26rpx text-[#999]">
            加载中...
          </view>
          <!-- 原文 -->
          <template v-else-if="activeTab === AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL">
            <view v-if="originType === 'image'" class="flex justify-center">
              <wd-img :src="doc?.url" width="100%" height="600rpx" mode="aspectFit" enable-preview />
            </view>
            <view v-else-if="originType === 'pdf'" class="rounded-12rpx bg-[#f7f8fa] p-24rpx text-26rpx text-[#666]">
              PDF 原文需在浏览器或系统阅读器中打开，点击下方「打开原文」查看
            </view>
            <template v-else-if="original?.content">
              <view class="mb-16rpx rounded-12rpx bg-[#e8f3ff] p-20rpx text-24rpx text-[#1677ff]">
                该类型在线展示解析后的纯文本，需要查看原文件请下载
              </view>
              <text class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-42rpx">{{ original.content }}</text>
            </template>
            <wd-empty v-else icon="content" tip="暂无可展示的原文，请下载原文件" />
            <view class="mt-24rpx">
              <wd-button block variant="plain" @click="handleOpenOrigin">
                {{ originType === 'pdf' ? '打开原文' : '下载原文' }}
              </wd-button>
            </view>
          </template>
          <!-- Markdown -->
          <template v-else-if="activeTab === AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN">
            <template v-if="markdown?.mdContent">
              <view v-if="markdown.mdSource === 'ORIGINAL'" class="mb-16rpx rounded-12rpx bg-[#e8f3ff] p-20rpx text-24rpx text-[#1677ff]">
                Markdown 源文件原文（Tika 读取），不是 Docling 转换结果
              </view>
              <YdMarkdown :content="markdown.mdContent" />
            </template>
            <wd-empty v-else icon="content" :tip="markdown?.mdEmptyReason || '解析器未产出 Markdown'" />
          </template>
          <!-- 解析摘要 -->
          <template v-else>
            <wd-cell-group v-if="summary" border>
              <wd-cell title="页数" :value="summary.pageCount ?? '-'" />
              <wd-cell title="结构元素" :value="summary.elementCount ?? '-'" />
              <wd-cell title="表格" :value="summary.tableCount ?? '-'" />
              <wd-cell title="图片" :value="summary.imageCount ?? 0" />
              <wd-cell title="分段数" :value="summary.chunkCount ?? '-'" />
              <wd-cell title="字符数" :value="summary.contentLength ?? '-'" />
              <wd-cell title="Token 数" :value="summary.tokens ?? '-'" />
              <wd-cell title="解析引擎" :value="getParseEngineLabel()" />
              <wd-cell v-if="summary.splitter" title="实际切分器" :value="summary.splitter" />
              <wd-cell title="解析快照" layout="vertical">
                <text class="whitespace-pre-wrap break-all text-22rpx text-[#666]">{{ JSON.stringify(summary.parseSnapshot || {}, null, 2) }}</text>
              </wd-cell>
              <wd-cell title="引擎信息" layout="vertical">
                <text class="whitespace-pre-wrap break-all text-22rpx text-[#666]">{{ JSON.stringify(summary.engineMetadata || {}, null, 2) }}</text>
              </wd-cell>
            </wd-cell-group>
            <wd-empty v-else icon="content" tip="暂无解析摘要" />
          </template>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiKnowledgeDocumentPreviewRespVO } from '@/api/ai1/knowledge/document'
import { computed, ref } from 'vue'
import { previewKnowledgeDocument } from '@/api/ai1/knowledge/document'
import YdMarkdown from '@/pages-ai1/components/yd-markdown/yd-markdown.vue'
import { getDictLabel } from '@/hooks/useDict'
import { AiKnowledgeDocumentPreviewTypeEnum, DICT_TYPE } from '@/utils/constants'
import { openAttachment } from '@/utils/download'
import { KnowledgeParseEngineEnum } from '../../constants'

const visible = ref(false) // 弹窗显示状态
const loading = ref(false) // 加载状态
const activeTab = ref<string>(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL) // 当前页签
const docId = ref<number>() // 文档编号
const doc = ref<AiKnowledgeDocumentPreviewRespVO>() // 文档基础信息
const original = ref<AiKnowledgeDocumentPreviewRespVO>() // 原文
const markdown = ref<AiKnowledgeDocumentPreviewRespVO>() // Markdown
const summaryResp = ref<AiKnowledgeDocumentPreviewRespVO>() // 解析摘要
const summary = computed(() => summaryResp.value?.summary) // 解析摘要内容

const originType = computed(() => { // 原文展示方式
  const ext = (doc.value?.fileType || doc.value?.name?.split('.').pop() || '').toLowerCase()
  if (ext === 'pdf') {
    return 'pdf'
  }
  if (['png', 'jpg', 'jpeg', 'gif', 'webp'].includes(ext)) {
    return 'image'
  }
  return 'text'
})

/** 解析引擎名称：内置引擎展示为 Tika */
function getParseEngineLabel() {
  const engine = summary.value?.parseSnapshot?.engine
  if (engine == null) {
    return '-'
  }
  return engine === KnowledgeParseEngineEnum.BUILTIN ? 'Tika' : getDictLabel(DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE, engine)
}

/** 按页签加载对应内容 */
async function loadTab(type: string) {
  if (!docId.value) {
    return
  }
  const cache = {
    [AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL]: original,
    [AiKnowledgeDocumentPreviewTypeEnum.MARKDOWN]: markdown,
    [AiKnowledgeDocumentPreviewTypeEnum.SUMMARY]: summaryResp,
  }[type]
  if (!cache || cache.value) {
    return
  }
  loading.value = true
  try {
    cache.value = await previewKnowledgeDocument(docId.value, type)
    doc.value = doc.value || cache.value
  } finally {
    loading.value = false
  }
}

/** 切换页签 */
function handleTabChange({ name }: { name: string }) {
  loadTab(name)
}

/** 打开弹窗 */
async function open(id: number) {
  visible.value = true
  docId.value = id
  activeTab.value = AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL
  doc.value = undefined
  original.value = undefined
  markdown.value = undefined
  summaryResp.value = undefined
  await loadTab(AiKnowledgeDocumentPreviewTypeEnum.ORIGINAL)
}

/** 打开 / 下载原文：H5 新窗口打开，小程序下载后用系统能力打开 */
function handleOpenOrigin() {
  openAttachment(doc.value?.url)
}

defineExpose({ open })
</script>
