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
      <view class="shrink-0 truncate px-32rpx pb-16rpx pr-80rpx pt-32rpx text-30rpx text-[#333] font-semibold">
        文档图片 · {{ knowledgeDocument?.name || '' }}
      </view>

      <scroll-view scroll-y class="min-h-0 flex-1">
        <view class="px-24rpx pb-40rpx">
          <view v-if="loading" class="py-80rpx text-center text-26rpx text-[#999]">
            加载中...
          </view>
          <wd-empty v-else-if="!images.length" icon="content" tip="该文档没有提取到图片" />
          <template v-else>
            <!-- 统计 -->
            <view class="grid grid-cols-3 mb-20rpx gap-16rpx">
              <view v-for="item in stats" :key="item.label" class="rounded-12rpx bg-[#f7f8fa] px-16rpx py-12rpx">
                <view class="text-34rpx text-[#333] font-semibold">
                  {{ item.value }}
                </view>
                <view class="text-22rpx text-[#999]">
                  {{ item.label }}
                </view>
              </view>
            </view>

            <!-- 当前图片：原图、来源与 OCR -->
            <view v-if="current" class="mb-24rpx rounded-12rpx bg-white">
              <view class="mb-12rpx flex items-center justify-between gap-16rpx">
                <text class="min-w-0 flex-1 break-all text-28rpx text-[#333] font-semibold">{{ getTitle(current) }}</text>
                <wd-tag :type="current.ocrText ? 'success' : 'default'" variant="light">
                  {{ current.ocrText ? '有 OCR 文本' : '无 OCR 文本' }}
                </wd-tag>
              </view>
              <view class="rounded-12rpx bg-[#f7f8fa] p-12rpx">
                <wd-img :src="current.url" width="100%" height="420rpx" mode="aspectFit" enable-preview />
              </view>
              <wd-cell-group border custom-class="mt-16rpx">
                <wd-cell title="来源页" :value="current.pageNo ?? '-'" />
                <wd-cell title="页内顺序" :value="current.sort ?? '-'" />
                <wd-cell v-if="current.sectionTitle" title="章节" :value="current.sectionTitle" />
                <wd-cell v-if="current.chunkId" title="关联分段" :value="`#${current.chunkId}`" is-link @click="handleChunk" />
                <wd-cell v-if="current.caption" title="图注" :value="current.caption" />
              </wd-cell-group>
              <template v-if="current.ocrText">
                <view class="mb-8rpx mt-20rpx text-26rpx text-[#333] font-semibold">
                  OCR 文本
                </view>
                <view class="whitespace-pre-wrap break-all rounded-12rpx bg-[#f7f8fa] px-20rpx py-16rpx text-24rpx text-[#666] leading-40rpx">
                  {{ current.ocrText }}
                </view>
              </template>
            </view>

            <!-- 按页选图 -->
            <view v-for="group in groups" :key="group.pageNo" class="mb-20rpx">
              <view class="mb-12rpx flex justify-between text-24rpx text-[#999] font-semibold">
                <text>{{ group.pageNo ? `第 ${group.pageNo} 页` : '未知页码' }}</text>
                <text>{{ group.list.length }} 张</text>
              </view>
              <view class="grid grid-cols-3 gap-16rpx">
                <view
                  v-for="item in group.list"
                  :key="item.id"
                  class="overflow-hidden border-2rpx rounded-8rpx border-solid"
                  :class="current?.id === item.id ? 'border-[#1677ff] bg-[#e8f3ff]' : 'border-[#ebedf0]'"
                  @click="current = item"
                >
                  <wd-img :src="item.url" width="100%" height="140rpx" mode="aspectFill" />
                  <view class="truncate px-8rpx py-6rpx text-22rpx text-[#666]">
                    {{ item.ocrText ? '[OCR] ' : '' }}{{ getTitle(item) }}
                  </view>
                </view>
              </view>
            </view>
          </template>
        </view>
      </scroll-view>
    </view>
  </wd-popup>
</template>

<script lang="ts" setup>
import type { AiKnowledgeDocumentImageRespVO, AiKnowledgeDocumentRespVO } from '@/api/ai1/knowledge/document'
import { computed, ref } from 'vue'
import { getKnowledgeDocumentImageList } from '@/api/ai1/knowledge/document'

const visible = ref(false) // 弹窗显示状态
const loading = ref(false) // 加载状态
const knowledgeDocument = ref<AiKnowledgeDocumentRespVO>() // 当前文档
const images = ref<AiKnowledgeDocumentImageRespVO[]>([]) // 图片列表
const current = ref<AiKnowledgeDocumentImageRespVO>() // 当前选中图片

const groups = computed(() => { // 按页码分组，页内按顺序
  const map = new Map<number, AiKnowledgeDocumentImageRespVO[]>()
  images.value.forEach((item) => {
    const key = item.pageNo ?? 0
    map.set(key, [...(map.get(key) || []), item])
  })
  return Array.from(map.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([pageNo, list]) => ({
      pageNo,
      list: list.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0)),
    }))
})

const stats = computed(() => [ // 统计：「涉及页」只是有图片的页数，不是文档总页数
  { label: '图片', value: images.value.length },
  { label: '涉及页', value: new Set(images.value.filter(item => item.pageNo).map(item => item.pageNo)).size },
  { label: '有 OCR 文本', value: images.value.filter(item => item.ocrText).length },
])

/** 图片标题：图号 + 图题，都没有时用图片编号兜底 */
function getTitle(item: AiKnowledgeDocumentImageRespVO) {
  return [item.figureNo, item.figureTitle].filter(Boolean).join(' ') || `图片 #${item.id}`
}

/** 打开弹窗 */
async function open(row: AiKnowledgeDocumentRespVO) {
  visible.value = true
  knowledgeDocument.value = row
  images.value = []
  current.value = undefined
  loading.value = true
  try {
    images.value = await getKnowledgeDocumentImageList(row.id)
    current.value = groups.value[0]?.list[0]
  } finally {
    loading.value = false
  }
}

/** 跳转到关联分段 */
function handleChunk() {
  if (!current.value?.chunkId || !knowledgeDocument.value) {
    return
  }
  visible.value = false
  uni.navigateTo({ url: `/pages-ai1/knowledge/chunk/index?documentId=${knowledgeDocument.value.id}&chunkId=${current.value.chunkId}` })
}

defineExpose({ open })
</script>
