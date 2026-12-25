<script lang="ts" setup>
import { computed, reactive } from 'vue'

import { getAgentMyPage } from '@/api/ai/agent'
import { getKnowledgeMyPage } from '@/api/ai/knowledge/knowledge'
import { getMcpMyPage } from '@/api/ai/mcp'
import { getSkillMyPage } from '@/api/ai/skill'
import { getAllMenuItems } from '@/pages/index'

interface QuickEntry {
  key: string
  title: string
  icon: string
  url: string
  description?: string // 固定描述；为空时展示「我的 x 个」
}

const CREATION_ORDER = [
  'write',
  'image',
  'music',
  'video',
  'mindmap',
  'ppt',
  'speech',
  'asr',
  'ocr',
  'drama',
] // 创作工具优先级

const MARKET_ENTRIES = [
  { title: 'Agent 市场', url: '/pages-ai/agent/market/index' },
  { title: '技能市场', url: '/pages-ai/skill/market/index' },
  { title: 'MCP 市场', url: '/pages-ai/mcp/market/index' },
  { title: '知识库市场', url: '/pages-ai/knowledge/market/index' },
]

const resourceCounts = reactive<Record<string, number | undefined>>({}) // 我的资源数量，取自个人分页的 total

const accessibleUrls = computed(() => new Set(getAllMenuItems().map(item => item.url).filter((url): url is string => !!url))) // 当前登录用户有权限访问的本地菜单路径集合

const creationUrl = computed(() => {
  for (const name of CREATION_ORDER) {
    const url = `/pages-ai/${name}/index`
    if (accessibleUrls.value.has(url)) {
      return url
    }
  }
  return ''
}) // AI 创作坊目录落地到第一个可访问的创作页

const quickEntries = computed<QuickEntry[]>(() => {
  const candidates: QuickEntry[] = [
    { key: 'agent', title: 'Agent 配置', icon: 'apps', url: '/pages-ai/agent/index' },
    { key: 'skill', title: '技能配置', icon: 'code', url: '/pages-ai/skill/index' },
    { key: 'mcp', title: 'MCP 配置', icon: 'link', url: '/pages-ai/mcp/index' },
    { key: 'knowledge', title: 'AI 知识库', icon: 'folder', url: '/pages-ai/knowledge/index' },
    {
      key: 'creation',
      title: 'AI 创作坊',
      icon: 'edit',
      url: creationUrl.value,
      description: '写作 · 绘图 · 音乐',
    },
    {
      key: 'workflow',
      title: 'AI 工作流',
      icon: 'tool',
      url: '/pages-ai/workflow/index',
      description: '运行已启用的流程',
    },
  ]
  return candidates.filter(entry => entry.url && accessibleUrls.value.has(entry.url))
}) // 快捷入口：按本地菜单与权限过滤可访问项

/** 入口描述：固定描述，或我的资源数量 */
function getEntryDescription(entry: QuickEntry) {
  if (entry.description) {
    return entry.description
  }
  const count = resourceCounts[entry.key]
  return count === undefined ? '我的资源' : `我的 ${count} 个`
}

/** 打开快捷入口或市场页面 */
function handleOpen(url: string) {
  uni.navigateTo({ url })
}

/** 加载我的资源数量：各取个人分页的 total，互不影响；失败时不展示数量 */
function getResourceCounts() {
  const params = { pageNo: 1, pageSize: 1 }
  const loaders: Record<string, () => Promise<{ total: number }>> = {
    agent: () => getAgentMyPage(params),
    skill: () => getSkillMyPage(params),
    mcp: () => getMcpMyPage(params),
    knowledge: () => getKnowledgeMyPage(params),
  }
  quickEntries.value.forEach((entry) => {
    loaders[entry.key]?.()
      .then((data) => {
        resourceCounts[entry.key] = data?.total
      })
      .catch(() => {
        resourceCounts[entry.key] = undefined
      })
  })
}

defineExpose({ getResourceCounts })
</script>

<template>
  <!-- 快捷入口与市场：按手机宽度上下排列，栅格自适应两列 -->
  <view class="mb-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
    <!-- 快捷入口 -->
    <view class="mb-20rpx flex items-center gap-12rpx">
      <text class="shrink-0 text-30rpx text-[#333] font-semibold">快捷入口</text>
      <text class="min-w-0 truncate text-22rpx text-[#999]">常用配置与创作工具</text>
    </view>
    <view v-if="quickEntries.length > 0" class="grid grid-cols-2 gap-16rpx">
      <view
        v-for="entry in quickEntries"
        :key="entry.key"
        class="flex items-center gap-16rpx border border-[#f0f0f0] rounded-12rpx border-solid bg-[#fafafa] p-18rpx"
        @click="handleOpen(entry.url)"
      >
        <view class="h-64rpx w-64rpx flex shrink-0 items-center justify-center rounded-12rpx bg-[#ecf5ff]">
          <wd-icon :name="entry.icon" size="34rpx" color="#1677ff" />
        </view>
        <view class="min-w-0 flex-1">
          <view class="truncate text-26rpx text-[#333] font-medium">
            {{ entry.title }}
          </view>
          <view class="mt-4rpx truncate text-22rpx text-[#999]">
            {{ getEntryDescription(entry) }}
          </view>
        </view>
      </view>
    </view>
    <view v-else class="py-32rpx text-center text-24rpx text-[#999]">
      暂无可访问的入口
    </view>

    <!-- 市场：2×2 栅格 -->
    <view class="mt-24rpx border-t border-t-[#f0f0f0] border-t-solid pt-24rpx">
      <view class="mb-20rpx flex items-center gap-12rpx">
        <text class="shrink-0 text-30rpx text-[#333] font-semibold">市场</text>
        <text class="min-w-0 truncate text-22rpx text-[#999]">发现公开资源</text>
      </view>
      <view class="grid grid-cols-2 gap-16rpx">
        <wd-button
          v-for="market in MARKET_ENTRIES"
          :key="market.url"
          size="small"
          variant="plain"
          block
          @click="handleOpen(market.url)"
        >
          {{ market.title }}
        </wd-button>
      </view>
    </view>
  </view>
</template>
