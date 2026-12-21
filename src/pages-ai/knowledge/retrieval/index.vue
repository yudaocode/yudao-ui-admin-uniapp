<!-- 知识库召回测试页 -->
<script lang="ts" setup>
import type { AiKnowledgeChunkSearchReqVO, AiKnowledgeChunkSearchRespVO } from '@/api/ai/knowledge/chunk'
import type { AiKnowledgeRespVO, AiKnowledgeSearchConfig } from '@/api/ai/knowledge/knowledge'
import type { AiModelRespVO } from '@/api/ai/model/model'

import { computed, onMounted, reactive, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { searchKnowledgeChunk, searchKnowledgeChunkForCompare } from '@/api/ai/knowledge/chunk'
import { getKnowledge, updateKnowledgeSearchConfig } from '@/api/ai/knowledge/knowledge'
import { getSimpleModelList } from '@/api/ai/model/model'
import { getDictLabel } from '@/hooks/useDict'
import { getDefaultSearchConfig } from '@/pages-ai/utils'
import { delay, navigateBackPlus } from '@/utils'
import { AiModelTypeEnum, DICT_TYPE, KnowledgeRetrievalModeEnum } from '@/utils/constants'
import { formatMsDuration } from '@/utils/date'
import { parseId } from '@/utils/id'
import { toFiniteNumber } from '@/utils/number'

type SearchItem = AiKnowledgeChunkSearchRespVO['list'][number] // 召回命中结果

const props = defineProps<{
  knowledgeId?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

/** 对比的一列：未运行 / 检索中 / 失败 / 完成 */
interface CompareColumn {
  status: 'idle' | 'loading' | 'error' | 'done'
  resp?: AiKnowledgeChunkSearchRespVO
  error?: string
}
type CompareMode = 'VECTOR' | 'HYBRID'

const toast = useToast()
const dialog = useDialog()
const knowledge = ref<AiKnowledgeRespVO>()
const rerankModelList = ref<AiModelRespVO[]>([])
const loading = ref(false)
const saving = ref(false)
const searched = ref(false)
const paramsVisible = ref(false) // 本次测试参数是否展开
const resp = ref<AiKnowledgeChunkSearchRespVO>() // 检索结果
const queryContent = ref('') // 测试问题
const rerankModelId = ref<number>() // 本次重排模型：空表示沿用库配置
const expanded = reactive<Record<number, boolean>>({}) // 展开的分段
const overrides = reactive<Record<keyof AiKnowledgeSearchConfig, number | null>>({
  topK: null,
  similarityThreshold: null,
  neighborChunkCount: null,
  recallCandidateCount: null,
  fusionStrategy: null,
  rrfK: null,
  denseWeight: null,
  rerankCandidateCount: null,
}) // 本次参数覆盖：null 表示沿用库配置

/** 库配置：只用于展示与占位，未配置的字段按默认值展示；召回、重排候选数为空时由后端按 Top K 推导 */
const libConfig = computed<AiKnowledgeSearchConfig>(() => {
  const config = knowledge.value?.searchConfig || {}
  return {
    ...getDefaultSearchConfig(),
    ...config,
    recallCandidateCount: config.recallCandidateCount,
    rerankCandidateCount: config.rerankCandidateCount,
  }
})
const results = computed<SearchItem[]>(() => resp.value?.list || [])
const modeLabel = computed(() => getDictLabel(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE, knowledge.value?.retrievalMode))
const stageCosts = computed(() => {
  const cost = resp.value?.diagnostics?.costMs || {}
  const names: Record<string, string> = {
    embeddingAndVector: '向量化与向量检索',
    keyword: '全文检索',
    fusion: '融合',
    rerank: '重排',
    neighbor: '相邻上下文',
    total: '总计',
  }
  const data: Record<string, number> = {}
  Object.entries(cost).forEach(([key, value]) => {
    if (value !== undefined && value !== null) {
      data[names[key] || key] = value
    }
  })
  return data
})
const hasOverrides = computed(() => Object.keys(getEffectiveOverrides()).length > 0 || !!rerankModelId.value)

const compareVisible = ref(false)
const comparing = ref(false)
const compareQuery = ref('')
const compare = reactive<Record<CompareMode, CompareColumn>>({
  VECTOR: { status: 'idle' },
  HYBRID: { status: 'idle' },
}) // 对比的两列
const compareColumns = computed(() => ([
  { mode: KnowledgeRetrievalModeEnum.VECTOR, label: '向量检索' },
  { mode: KnowledgeRetrievalModeEnum.HYBRID, label: '混合检索' },
] as { mode: CompareMode, label: string }[]).map(column => ({ ...column, state: getCompareState(compare[column.mode]) }))) // 对比列与状态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/knowledge/index')
}

/** 设置覆盖项：清空时回到 null，表示沿用库配置 */
function setOverride(key: keyof AiKnowledgeSearchConfig, value: unknown) {
  overrides[key] = toFiniteNumber(value) ?? null
}

/** 仅保留有值的覆盖项 */
function getEffectiveOverrides(): AiKnowledgeSearchConfig {
  const data: Record<string, number> = {}
  Object.entries(overrides).forEach(([key, value]) => {
    if (value !== null && value !== undefined) {
      data[key] = value
    }
  })
  return data as AiKnowledgeSearchConfig
}

/** 格式化分数 */
function fmt(score?: number) {
  return score === undefined || score === null ? '' : score.toFixed(4)
}

/** 调用召回测试接口 */
async function getRetrievalResult() {
  const knowledgeId = parseId(props.knowledgeId)
  if (!knowledgeId) {
    return
  }
  if (!queryContent.value) {
    toast.warning('请输入测试问题')
    return
  }
  loading.value = true
  resp.value = undefined
  try {
    resp.value = await searchKnowledgeChunk({
      knowledgeId,
      content: queryContent.value,
      searchConfig: getEffectiveOverrides(),
      rerankModelId: rerankModelId.value,
    })
    searched.value = true
  } finally {
    loading.value = false
  }
}

/** 对比列的结果 */
function compareList(mode: CompareMode) {
  return compare[mode].resp?.list || []
}

/** 是否两边都命中 */
function inBothCompareLists(chunkId: number) {
  return compareList('VECTOR').some(item => item.chunkId === chunkId)
    && compareList('HYBRID').some(item => item.chunkId === chunkId)
}

/** 每列的状态标签 */
function getCompareState(column: CompareColumn): { text: string, type: 'default' | 'danger' | 'warning' | 'success' } {
  if (column.status === 'idle') {
    return {
      text: '未运行',
      type: 'default',
    }
  }
  if (column.status === 'loading') {
    return {
      text: '检索中',
      type: 'default',
    }
  }
  if (column.status === 'error') {
    return {
      text: '失败',
      type: 'danger',
    }
  }
  const count = column.resp?.list?.length || 0
  if (column.resp?.degraded) {
    return {
      text: `已降级 · ${count} 条`,
      type: 'warning',
    }
  }
  if (count === 0) {
    return {
      text: '无命中',
      type: 'default',
    }
  }
  return { text: `${count} 条`, type: 'success' }
}

/** 同一问题、同一组参数并行检索两次，只有检索方式不同；检索方式只随本次请求发送 */
async function handleCompare() {
  const knowledgeId = parseId(props.knowledgeId)
  if (!knowledgeId) {
    return
  }
  if (!queryContent.value) {
    toast.warning('请输入测试问题')
    return
  }
  compareVisible.value = true
  comparing.value = true
  compareQuery.value = queryContent.value
  const req: AiKnowledgeChunkSearchReqVO = {
    knowledgeId,
    content: queryContent.value,
    searchConfig: getEffectiveOverrides(),
    rerankModelId: rerankModelId.value,
  }
  try {
    await Promise.all((Object.keys(compare) as CompareMode[]).map(async (mode) => {
      const column = compare[mode]
      column.status = 'loading'
      column.resp = undefined
      column.error = undefined
      try {
        const result = await searchKnowledgeChunkForCompare({ ...req, retrievalMode: mode })
        if ('failed' in result) {
          column.status = 'error'
          column.error = result.msg
        } else {
          column.status = 'done'
          column.resp = result
        }
      } catch (error) {
        column.status = 'error'
        column.error = error instanceof Error ? error.message : '请求失败，请稍后重试'
      }
    }))
  } finally {
    comparing.value = false
  }
}

/** 保存为库配置：searchConfig 由后端与库配置逐字段合并；不改重排模型时沿用库的重排模型 */
async function handleSaveConfig() {
  const knowledgeId = parseId(props.knowledgeId)
  if (!knowledgeId) {
    return
  }
  try {
    await dialog.confirm({ title: '提示', msg: '确认把本次测试参数保存为知识库配置吗？' })
  } catch {
    return
  }
  saving.value = true
  try {
    await updateKnowledgeSearchConfig({
      id: knowledgeId,
      searchConfig: getEffectiveOverrides(),
      rerankModelId: rerankModelId.value ?? knowledge.value?.rerankModelId ?? null,
    })
    toast.success('已保存为库配置')
    await loadKnowledge()
    Object.keys(overrides).forEach(key => (overrides[key as keyof AiKnowledgeSearchConfig] = null))
    rerankModelId.value = undefined
  } finally {
    saving.value = false
  }
}

/** 文档名、分段号、页码、章节跳到分段页，按 documentId、chunkId 定位 */
function goChunk(item: SearchItem) {
  uni.navigateTo({ url: `/pages-ai/knowledge/chunk/index?documentId=${item.documentId}&chunkId=${item.chunkId}` })
}

/** 加载知识库 */
async function loadKnowledge() {
  const knowledgeId = parseId(props.knowledgeId)
  if (!knowledgeId) {
    return
  }
  knowledge.value = await getKnowledge(knowledgeId)
}

/** 初始化 */
onMounted(async () => {
  // 参数校验
  if (!parseId(props.knowledgeId)) {
    toast.error('知识库 ID 不存在，无法进行召回测试')
    delay(handleBack)
    return
  }
  rerankModelList.value = await getSimpleModelList(AiModelTypeEnum.RERANK)
  await loadKnowledge()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="召回测试"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <scroll-view scroll-y class="min-h-0 flex-1">
      <view class="p-24rpx">
        <!-- 当前库配置（只读） -->
        <view class="rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="text-30rpx text-[#333] font-semibold">
            {{ knowledge?.name }}
          </view>
          <view class="mt-12rpx rounded-12rpx bg-[#f7f8fa] p-16rpx text-24rpx text-[#666] leading-38rpx">
            <view>
              当前配置：{{ modeLabel }} · Top K {{ libConfig.topK }} · 阈值
              {{ libConfig.similarityThreshold }} · 相邻 {{ libConfig.neighborChunkCount ?? 0 }}
            </view>
            <view v-if="knowledge?.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID">
              融合 {{ getDictLabel(DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY, libConfig.fusionStrategy) }}
              · 候选 {{ libConfig.recallCandidateCount }}
            </view>
          </view>

          <!-- 测试问题 -->
          <view class="mt-20rpx">
            <wd-textarea
              v-model="queryContent"
              placeholder="请输入测试问题"
              :maxlength="200"
              show-word-limit
              custom-class="rounded-12rpx bg-[#f7f8fa]"
            />
          </view>
        </view>

        <!-- 本次测试参数 -->
        <view class="mt-24rpx overflow-hidden rounded-16rpx bg-white shadow-sm">
          <wd-cell
            title="本次测试参数"
            :label="hasOverrides ? '已设置覆盖参数' : '留空表示沿用库配置'"
            is-link center
            :arrow-direction="paramsVisible ? 'up' : 'down'"
            @click="paramsVisible = !paramsVisible"
          />
          <wd-form v-show="paramsVisible" :model="overrides">
            <wd-cell-group border>
              <wd-form-item title="Top K" title-width="240rpx">
                <wd-input-number :model-value="overrides.topK ?? ''" allow-null :update-on-init="false" :min="1" :max="100" :placeholder="String(libConfig.topK ?? '')" @update:model-value="value => setOverride('topK', value)" />
              </wd-form-item>
              <wd-form-item title="相似度阈值" title-width="240rpx">
                <wd-input-number :model-value="overrides.similarityThreshold ?? ''" allow-null :update-on-init="false" :min="0" :max="1" :step="0.05" :precision="2" :placeholder="String(libConfig.similarityThreshold ?? '')" @update:model-value="value => setOverride('similarityThreshold', value)" />
              </wd-form-item>
              <wd-form-item title="相邻上下文段数" title-width="240rpx">
                <wd-input-number :model-value="overrides.neighborChunkCount ?? ''" allow-null :update-on-init="false" :min="0" :max="3" :placeholder="String(libConfig.neighborChunkCount ?? '')" @update:model-value="value => setOverride('neighborChunkCount', value)" />
              </wd-form-item>
              <yd-form-picker
                v-model="rerankModelId"
                label="重排模型"
                label-width="240rpx"
                placeholder="沿用库配置"
                :columns="rerankModelList"
                label-key="name"
                value-key="id"
                clearable
              />
              <wd-form-item title="召回候选上限" title-width="240rpx">
                <wd-input-number :model-value="overrides.recallCandidateCount ?? ''" allow-null :update-on-init="false" :min="1" :max="500" :placeholder="String(libConfig.recallCandidateCount ?? '')" @update:model-value="value => setOverride('recallCandidateCount', value)" />
              </wd-form-item>
              <yd-form-picker
                v-model="overrides.fusionStrategy"
                label="融合策略"
                label-width="240rpx"
                placeholder="沿用库配置"
                :dict-type="DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY"
                clearable
              />
              <wd-form-item title="RRF K" title-width="240rpx">
                <wd-input-number :model-value="overrides.rrfK ?? ''" allow-null :update-on-init="false" :min="1" :max="200" :placeholder="String(libConfig.rrfK ?? '')" @update:model-value="value => setOverride('rrfK', value)" />
              </wd-form-item>
              <wd-form-item title="向量权重" title-width="240rpx">
                <wd-input-number :model-value="overrides.denseWeight ?? ''" allow-null :update-on-init="false" :min="0" :max="1" :step="0.1" :precision="2" :placeholder="String(libConfig.denseWeight ?? '')" @update:model-value="value => setOverride('denseWeight', value)" />
              </wd-form-item>
              <wd-form-item title="重排候选数" title-width="240rpx">
                <wd-input-number :model-value="overrides.rerankCandidateCount ?? ''" allow-null :update-on-init="false" :min="1" :max="200" :placeholder="String(libConfig.rerankCandidateCount ?? '')" @update:model-value="value => setOverride('rerankCandidateCount', value)" />
              </wd-form-item>
            </wd-cell-group>
          </wd-form>
        </view>

        <!-- 操作 -->
        <view class="mt-24rpx flex gap-16rpx">
          <wd-button class="flex-1" variant="plain" :disabled="!hasOverrides" :loading="saving" @click="handleSaveConfig">
            保存为库配置
          </wd-button>
          <wd-button class="flex-1" type="primary" :loading="loading" @click="getRetrievalResult">
            {{ searched ? '重新测试' : '开始测试' }}
          </wd-button>
        </view>
        <wd-button class="mt-16rpx" block variant="plain" :loading="comparing" @click="handleCompare">
          向量 vs 混合对比
        </wd-button>
        <view class="mt-8rpx text-22rpx text-[#999] leading-34rpx">
          同一问题、同一组参数分别按向量、混合检索；检索方式只作用于本次请求，不修改库配置
        </view>

        <!-- 向量 vs 混合对比 -->
        <view v-if="compareVisible" class="mt-24rpx rounded-16rpx bg-white p-24rpx shadow-sm">
          <view class="flex items-center">
            <text class="text-28rpx text-[#333] font-semibold">向量 vs 混合对比</text>
            <text class="ml-12rpx min-w-0 flex-1 truncate text-22rpx text-[#999]">「{{ compareQuery }}」</text>
            <text class="text-24rpx text-[#999]" @click="compareVisible = false">关闭</text>
          </view>
          <view
            v-for="column in compareColumns"
            :key="column.mode"
            class="mt-20rpx border border-[#eee] rounded-12rpx border-solid p-20rpx"
          >
            <view class="mb-12rpx flex items-center gap-12rpx">
              <text class="text-26rpx font-semibold">{{ column.label }}</text>
              <wd-tag :type="column.state.type">
                {{ column.state.text }}
              </wd-tag>
              <text v-if="compare[column.mode].resp?.diagnostics?.costMs?.total != null" class="ml-auto text-22rpx text-[#999]">
                {{ formatMsDuration(compare[column.mode].resp!.diagnostics!.costMs!.total) }}
              </text>
            </view>
            <view v-if="compare[column.mode].status === 'error'" class="rounded-8rpx bg-[#fff1f0] p-16rpx text-24rpx text-[#f5222d]">
              {{ compare[column.mode].error }}
            </view>
            <view v-else-if="compare[column.mode].resp?.degraded" class="mb-12rpx rounded-8rpx bg-[#fffbe6] p-16rpx text-24rpx text-[#d48806]">
              <view v-for="(reason, index) in compare[column.mode].resp!.degradeReasons" :key="index">
                {{ reason }}
              </view>
            </view>
            <view
              v-if="compare[column.mode].status === 'done' && !compareList(column.mode).length"
              class="py-16rpx text-center text-24rpx text-[#999]"
            >
              没有命中：可调低相似度阈值或加大 Top K
            </view>
            <view
              v-for="(item, index) in compareList(column.mode)"
              :key="item.chunkId"
              class="mb-12rpx rounded-8rpx bg-[#f7f8fa] p-16rpx text-24rpx"
            >
              <view class="mb-8rpx flex flex-wrap items-center gap-8rpx text-[#999]">
                <text class="text-[#333] font-semibold">#{{ index + 1 }}</text>
                <text class="text-[#1677ff]" @click="goChunk(item)">
                  {{ item.documentName || '未知文档' }}{{ item.sort != null ? ` · 分段 #${item.sort}` : '' }}
                </text>
                <wd-tag v-if="inBothCompareLists(item.chunkId)" type="success">
                  两边都命中
                </wd-tag>
                <text class="ml-auto">{{ fmt(item.score) }}</text>
              </view>
              <view class="line-clamp-3 whitespace-pre-wrap break-all text-[#666]">
                {{ item.content }}
              </view>
            </view>
          </view>
        </view>

        <!-- 各阶段条数与耗时 -->
        <view v-if="resp?.diagnostics" class="mt-24rpx flex flex-wrap gap-12rpx">
          <wd-tag>向量 {{ resp.diagnostics.vectorCount ?? 0 }} 条</wd-tag>
          <wd-tag>关键词 {{ resp.diagnostics.keywordCount ?? 0 }} 条</wd-tag>
          <wd-tag>融合 {{ resp.diagnostics.fusedCount ?? 0 }} 条</wd-tag>
          <wd-tag>重排 {{ resp.diagnostics.rerankCount ?? 0 }} 条</wd-tag>
          <wd-tag v-for="(cost, name) in stageCosts" :key="name" type="success">
            {{ name }} {{ formatMsDuration(cost) }}
          </wd-tag>
        </view>
        <view v-if="resp?.degraded" class="mt-16rpx rounded-12rpx bg-[#fffbe6] p-20rpx text-24rpx text-[#d48806]">
          <view class="font-semibold">
            已降级
          </view>
          <view v-for="(reason, index) in resp.degradeReasons" :key="index">
            {{ reason }}
          </view>
        </view>

        <!-- 召回结果 -->
        <view v-if="loading" class="py-60rpx text-center text-26rpx text-[#999]">
          正在检索中...
        </view>
        <view v-else-if="results.length > 0" class="mb-16rpx mt-24rpx text-28rpx text-[#333] font-semibold">
          {{ results.length }} 个召回段落
        </view>
        <view v-else class="py-60rpx text-center text-26rpx text-[#999]">
          {{ searched ? '没有命中：可在本次测试参数里调低相似度阈值，或加大 Top K' : '暂无召回结果' }}
        </view>

        <view
          v-for="item in results"
          :key="item.chunkId"
          class="mb-24rpx rounded-16rpx bg-white p-24rpx shadow-sm"
        >
          <view class="mb-12rpx flex flex-wrap items-center gap-8rpx text-22rpx">
            <dict-tag v-if="item.source != null" :type="DICT_TYPE.AI_KNOWLEDGE_CHUNK_SOURCE" :value="item.source" />
            <wd-tag v-if="item.vectorScore != null">
              向量 {{ fmt(item.vectorScore) }}
            </wd-tag>
            <wd-tag v-if="item.keywordScore != null">
              关键词 {{ fmt(item.keywordScore) }}
            </wd-tag>
            <wd-tag v-if="item.fusedScore != null" type="success">
              融合 {{ fmt(item.fusedScore) }}
            </wd-tag>
            <wd-tag v-if="item.rerankScore != null" type="danger">
              重排 {{ fmt(item.rerankScore) }}
            </wd-tag>
            <text class="ml-auto text-[#999]">{{ item.contentLength }} 字符 · {{ item.tokens }} Token</text>
          </view>

          <!-- 相邻上下文：前 -->
          <template v-if="expanded[item.chunkId] && item.neighborBefore?.length">
            <view class="mb-8rpx text-22rpx text-[#999]">
              相邻上下文（前）
            </view>
            <view
              v-for="neighbor in item.neighborBefore"
              :key="neighbor.chunkId"
              class="mb-8rpx whitespace-pre-wrap break-all border border-[#e5e5e5] rounded-8rpx border-dashed p-12rpx text-22rpx text-[#666]"
            >
              <text v-if="neighbor.sort != null" class="mr-8rpx text-[#999]">#{{ neighbor.sort }}</text>{{ neighbor.content }}
            </view>
          </template>

          <view class="mb-8rpx text-22rpx text-[#999]">
            命中分段
          </view>
          <view
            class="mb-16rpx whitespace-pre-wrap break-all rounded-8rpx bg-[#f7f8fa] p-16rpx text-26rpx text-[#333]"
            :class="{ 'line-clamp-3': !expanded[item.chunkId] }"
          >
            {{ item.content }}
          </view>

          <!-- 相邻上下文：后 -->
          <template v-if="expanded[item.chunkId] && item.neighborAfter?.length">
            <view class="mb-8rpx text-22rpx text-[#999]">
              相邻上下文（后）
            </view>
            <view
              v-for="neighbor in item.neighborAfter"
              :key="neighbor.chunkId"
              class="mb-8rpx whitespace-pre-wrap break-all border border-[#e5e5e5] rounded-8rpx border-dashed p-12rpx text-22rpx text-[#666]"
            >
              <text v-if="neighbor.sort != null" class="mr-8rpx text-[#999]">#{{ neighbor.sort }}</text>{{ neighbor.content }}
            </view>
          </template>

          <!-- 图片文字证据与原图 -->
          <view v-if="item.images?.length" class="my-16rpx flex flex-wrap gap-16rpx">
            <view v-for="img in item.images" :key="img.id" class="w-300rpx text-22rpx text-[#666]">
              <wd-img :src="img.url" width="300rpx" height="180rpx" radius="8rpx" mode="aspectFill" enable-preview />
              <wd-tag type="success" class="mt-8rpx">
                直接命中
              </wd-tag>
              <view v-if="img.figureNo || img.figureTitle" class="truncate">
                {{ [img.figureNo, img.figureTitle].filter(Boolean).join(' ') }}
              </view>
              <view v-if="img.sectionTitle" class="truncate text-[#1677ff]" @click="goChunk(item)">
                {{ img.sectionTitle }}
              </view>
              <view v-if="img.pageNo" class="text-[#1677ff]" @click="goChunk(item)">
                第 {{ img.pageNo }} 页
              </view>
              <view v-if="img.caption" class="line-clamp-2 text-[#999]">
                {{ img.caption }}
              </view>
              <view v-if="img.ocrText" class="line-clamp-2 text-[#999]">
                OCR：{{ img.ocrText }}
              </view>
            </view>
          </view>

          <view class="flex items-center justify-between">
            <view class="min-w-0 flex-1 truncate text-24rpx text-[#1677ff]" @click="goChunk(item)">
              {{ item.documentName || '未知文档' }}{{ item.sort != null ? ` · 分段 #${item.sort}` : '' }}
            </view>
            <wd-button size="small" variant="plain" @click="expanded[item.chunkId] = !expanded[item.chunkId]">
              {{ expanded[item.chunkId] ? '收起' : '展开' }}
            </wd-button>
          </view>
        </view>
      </view>
    </scroll-view>
  </view>
</template>
