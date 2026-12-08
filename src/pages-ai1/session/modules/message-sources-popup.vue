<template>
  <!-- 消息来源：展示单条助手消息的网页、知识引用；整个会话共用一个 -->
  <wd-popup
    :model-value="!!message"
    position="bottom"
    root-portal
    custom-style="border-radius: 24rpx 24rpx 0 0;"
    @close="emit('close')"
  >
    <view class="h-[70vh] flex flex-col overflow-hidden bg-white">
      <!-- 标题：两类来源都有时可切换 -->
      <view class="flex shrink-0 items-center gap-16rpx border-b border-b-[#f0f0f0] border-b-solid px-28rpx py-24rpx">
        <view v-if="webPages.length > 0 && chunkCount > 0" class="flex gap-12rpx">
          <view
            v-for="tab in tabs"
            :key="tab.value"
            class="rounded-full px-20rpx py-8rpx text-24rpx"
            :class="activeType === tab.value ? 'bg-[#e6f4ff] text-[#1677ff]' : 'bg-[#f5f5f5] text-[#666]'"
            @click="emit('update:type', tab.value)"
          >
            {{ tab.label }}
          </view>
        </view>
        <text v-else class="text-30rpx text-[#333] font-semibold">
          {{ (activeType === AiSessionSourceTypeEnum.WEB ? webLabel : knowledgeLabel) || '来源' }}
        </text>
        <view class="ml-auto" @click="emit('close')">
          <wd-icon name="close" size="36rpx" color="#666" />
        </view>
      </view>
      <!-- 内容：独立滚动 -->
      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="px-28rpx pb-[calc(24rpx+env(safe-area-inset-bottom))]">
          <!-- 网页：标题、站点与原链接、摘要 -->
          <template v-if="activeType === AiSessionSourceTypeEnum.WEB && webPages.length > 0">
            <view
              v-for="(page, index) in webPages"
              :key="index"
              class="flex gap-16rpx border-b border-b-[#f0f0f0] border-b-solid py-20rpx"
            >
              <text class="w-32rpx shrink-0 text-right text-22rpx text-[#bbb] leading-40rpx">{{ index + 1 }}</text>
              <view class="min-w-0 flex-1">
                <view
                  class="line-clamp-2 break-all text-26rpx font-medium leading-40rpx"
                  :class="getWebPageHref(page) ? 'text-[#1677ff]' : 'text-[#333]'"
                  @click="handleOpenWebPage(page)"
                >
                  {{ page.title || page.name || page.url || '未命名网页' }}
                </view>
                <view v-if="(page.title && page.name) || page.url" class="truncate text-22rpx text-[#bbb] leading-36rpx">
                  <text v-if="page.title && page.name">{{ page.name }}<text v-if="page.url"> · </text></text>
                  {{ page.url }}
                </view>
                <view v-if="page.summary || page.snippet" class="line-clamp-6 mt-8rpx break-all text-24rpx text-[#666] leading-38rpx">
                  {{ page.summary || page.snippet }}
                </view>
              </view>
            </view>
          </template>
          <!-- 知识引用：知识库 > 文档 > 分段 -->
          <template v-else-if="activeType === AiSessionSourceTypeEnum.KNOWLEDGE && chunkCount > 0">
            <view v-for="knowledge in knowledgeGroups" :key="knowledge.key" class="py-16rpx">
              <view
                v-if="knowledge.id != null || knowledgeGroups.length > 1"
                class="mb-12rpx flex items-center gap-12rpx text-22rpx text-[#999]"
              >
                <text>{{ knowledge.id != null ? `知识库 #${knowledge.id}` : '未标注知识库' }}</text>
                <text class="text-[#bbb]">{{ knowledge.documents.length }} 篇文档</text>
              </view>
              <view
                v-for="doc in knowledge.documents"
                :key="doc.key"
                class="mb-16rpx overflow-hidden border border-[#f0f0f0] rounded-12rpx border-solid"
              >
                <view class="flex items-start gap-12rpx bg-[#f7f8fa] px-20rpx py-16rpx">
                  <wd-icon name="file" size="28rpx" color="#999" />
                  <text class="min-w-0 flex-1 break-all text-26rpx text-[#333] font-semibold">{{ doc.name || '未命名文档' }}</text>
                  <text class="shrink-0 text-22rpx text-[#bbb]">{{ doc.chunks.length }} 个分段</text>
                </view>
                <view
                  v-for="(chunk, index) in doc.chunks"
                  :key="index"
                  class="border-t border-t-[#f0f0f0] border-t-solid px-20rpx py-16rpx"
                >
                  <view class="mb-4rpx text-22rpx text-[#bbb]">
                    分段{{ chunk.id != null ? ` #${chunk.id}` : ` ${index + 1}` }}
                  </view>
                  <view class="whitespace-pre-wrap break-all text-24rpx text-[#666] leading-40rpx">
                    {{ chunk.content }}
                  </view>
                </view>
              </view>
            </view>
          </template>
          <view v-else class="py-64rpx text-center text-26rpx text-[#bbb]">
            暂无来源
          </view>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { SessionMessageChunk, SessionMessageWebPage } from '@/api/ai1/session/message'
import type { AiSessionMessageItem, SessionSourceType } from '@/pages-ai1/utils/session'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed } from 'vue'
import { getSessionKnowledgeLabel } from '@/pages-ai1/utils/format'
import { getSessionWebPages } from '@/pages-ai1/utils/session'
import { AiSessionSourceTypeEnum } from '@/utils/constants'

/** 知识引用的文档 */
interface SourceDocument {
  key: string // 分组标识
  name?: string // 文档名称
  chunks: SessionMessageChunk[] // 命中的分段，保持原顺序
}

/** 知识引用的知识库 */
interface SourceKnowledge {
  key: string // 分组标识
  id?: number // 知识库编号，老记录可能为空
  documents: SourceDocument[] // 引用的文档
}

const props = defineProps<{
  message?: AiSessionMessageItem // 查看来源的消息，为空时不展示
  type: SessionSourceType // 来源类型
}>()

const emit = defineEmits<{
  'update:type': [type: SessionSourceType] // 切换来源类型
  'close': [] // 关闭
}>()

const toast = useToast()
const webPages = computed(() => getSessionWebPages(props.message?.webSearchPages)) // 去重后的网页
const chunkCount = computed(() => props.message?.chunks?.length || 0) // 知识引用条数
const webLabel = computed(() => webPages.value.length > 0 ? `${webPages.value.length} 个网页` : '') // 网页标签文案
const knowledgeLabel = computed(() => getSessionKnowledgeLabel(props.message?.chunks)) // 知识引用标签文案
const tabs = computed<{ label: string, value: SessionSourceType }[]>(() => [ // 来源切换项
  { label: webLabel.value, value: AiSessionSourceTypeEnum.WEB },
  { label: knowledgeLabel.value, value: AiSessionSourceTypeEnum.KNOWLEDGE },
])

const knowledgeGroups = computed(() => { // 知识引用分组：按知识库、文档聚合；缺知识库编号的引用归入同一组，缺文档编号时按文档名称聚合
  const knowledgeMap = new Map<string, SourceKnowledge>()
  const documentMap = new Map<string, SourceDocument>()
  ;(props.message?.chunks || []).forEach((chunk) => {
    const knowledgeKey = chunk.knowledgeId == null ? 'none' : `id:${chunk.knowledgeId}`
    let knowledge = knowledgeMap.get(knowledgeKey)
    if (!knowledge) {
      knowledge = { key: knowledgeKey, id: chunk.knowledgeId ?? undefined, documents: [] }
      knowledgeMap.set(knowledgeKey, knowledge)
    }
    const documentKey = knowledgeKey + (chunk.documentId == null ? `|name:${chunk.documentName || ''}` : `|id:${chunk.documentId}`)
    let doc = documentMap.get(documentKey)
    if (!doc) {
      doc = { key: documentKey, name: chunk.documentName, chunks: [] }
      documentMap.set(documentKey, doc)
      knowledge.documents.push(doc)
    }
    doc.chunks.push(chunk)
  })
  return Array.from(knowledgeMap.values())
})

const activeType = computed<SessionSourceType>(() => { // 实际展示的来源类型：所选类型没有数据时，展示另一类
  if (props.type === AiSessionSourceTypeEnum.WEB) {
    return webPages.value.length > 0 || chunkCount.value === 0 ? AiSessionSourceTypeEnum.WEB : AiSessionSourceTypeEnum.KNOWLEDGE
  }
  return chunkCount.value > 0 || webPages.value.length === 0 ? AiSessionSourceTypeEnum.KNOWLEDGE : AiSessionSourceTypeEnum.WEB
})

/** 网页的可点击地址：只有 http(s) 地址才生成链接 */
function getWebPageHref(page: SessionMessageWebPage) {
  const url = (page.url || '').trim()
  return /^https?:\/\//i.test(url) ? url : undefined
}

/** 打开网页：H5 新窗口打开；小程序不能打开外部链接，复制地址 */
function handleOpenWebPage(page: SessionMessageWebPage) {
  const url = getWebPageHref(page)
  if (!url) {
    return
  }
  // #ifdef H5
  window.open(url, '_blank', 'noopener,noreferrer')
  // #endif
  // #ifndef H5
  uni.setClipboardData({ data: url, success: () => toast.success('链接已复制') })
  // #endif
}
</script>
