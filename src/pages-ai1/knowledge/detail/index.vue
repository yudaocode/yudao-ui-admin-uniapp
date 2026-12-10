<!-- 知识库详情页 -->
<script lang="ts" setup>
import type { AiKnowledgeRespVO } from '@/api/ai1/knowledge/knowledge'
import type { AiModelRespVO } from '@/api/ai1/model/model'

import { onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'

import { deleteKnowledgeMy, getKnowledge, updateKnowledgePublicStatus } from '@/api/ai1/knowledge/knowledge'
import { getSimpleModelList } from '@/api/ai1/model/model'
import { useAccess } from '@/hooks/useAccess'
import { getDictLabel } from '@/hooks/useDict'
import { useUserStore } from '@/store/user'
import { delay, navigateBackPlus } from '@/utils'
import { AiModelTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import {
  KnowledgeDedupStrategyEnum,
  KnowledgeFusionStrategyEnum,
  KnowledgeParseEngineEnum,
  KnowledgeRetrievalModeEnum,
} from '../constants'

const props = withDefaults(defineProps<{
  id?: number | any
  scene?: 'my' | 'manager' | 'market' // 入口：我的知识库、管理、市场
}>(), {
  scene: 'my',
})

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const userStore = useUserStore()
const detailData = ref<AiKnowledgeRespVO>()
const deleting = ref(false)
const rerankModelList = ref<AiModelRespVO[]>([])
const ocrModelList = ref<AiModelRespVO[]>([])

const hasFooter = computed(() => {
  if (props.scene === 'manager') {
    return hasAccessByCodes(['ai1:knowledge:update'])
  }
  if (props.scene === 'market') {
    return !!detailData.value && detailData.value.userId === userStore.userInfo.userId
  }
  return true
}) // 底部操作：管理需公开权限，市场仅本人可跳转

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/knowledge/index')
}

/** 模型名称 */
function getModelName(list: AiModelRespVO[], id?: number) {
  return id ? list.find(item => item.id === id)?.name : undefined
}

/** 解析引擎名称：内置引擎展示为 Tika */
function getParseEngineLabel() {
  const engine = detailData.value?.parseConfig?.engine
  if (engine == null) {
    return '-'
  }
  return engine === KnowledgeParseEngineEnum.BUILTIN ? 'Tika' : getDictLabel(DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE, engine)
}

/** 加载知识库详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getKnowledge(props.id)
  } finally {
    toast.close()
  }
}

/** 文档管理 */
function handleDocument() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/document/index?knowledgeId=${props.id}` })
}

/** 召回测试 */
function handleRetrieval() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/retrieval/index?knowledgeId=${props.id}` })
}

/** 编辑知识库 */
function handleEdit() {
  uni.navigateTo({ url: `/pages-ai1/knowledge/form/index?id=${props.id}` })
}

/** 去个人管理 */
function handleMyKnowledge() {
  uni.navigateTo({ url: '/pages-ai1/knowledge/index' })
}

/** 删除知识库 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  const agentTip = detailData.value?.agentCount ? `被 ${detailData.value.agentCount} 个 Agent 引用，` : ''
  try {
    await dialog.confirm({ title: '提示', msg: `${agentTip}是否确认删除该知识库？` })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteKnowledgeMy(props.id)
    toast.success('删除成功')
    uni.$emit('ai1:knowledge:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 公开 / 不公开 */
async function handlePublicStatus() {
  if (!detailData.value?.id) {
    return
  }
  const publicStatus = !detailData.value.publicStatus
  try {
    await dialog.confirm({ title: '提示', msg: `确认要将知识库【${detailData.value.name}】设为【${publicStatus ? '公开' : '不公开'}】吗？` })
  } catch {
    return
  }
  await updateKnowledgePublicStatus(detailData.value.id, publicStatus)
  toast.success('操作成功')
  uni.$emit('ai1:knowledge-manager:reload')
  await getDetail()
}

/** 初始化 */
onMounted(async () => {
  uni.$on('ai1:knowledge:detail-reload', getDetail)
  getDetail()
  const [rerankList, ocrList] = await Promise.all([
    getSimpleModelList(AiModelTypeEnum.RERANK),
    getSimpleModelList(AiModelTypeEnum.OCR),
  ])
  rerankModelList.value = rerankList
  ocrModelList.value = ocrList
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:knowledge:detail-reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="知识库详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 基本信息 -->
    <view>
      <wd-cell-group title="基本信息" border>
        <wd-cell title="头像">
          <wd-img v-if="detailData?.avatar" :src="detailData.avatar" width="80rpx" height="80rpx" radius="8rpx" mode="aspectFill" enable-preview />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="名称" :value="detailData?.name || '-'" />
        <wd-cell title="描述" :value="detailData?.description || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.COMMON_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell v-if="props.scene === 'manager'" title="创建者" :value="detailData?.ownerName || (detailData?.userId ? `用户#${detailData.userId}` : '-')" />
        <wd-cell v-if="props.scene === 'manager'" title="公开状态">
          <wd-tag :type="detailData?.publicStatus ? 'success' : 'default'" variant="light">
            {{ detailData?.publicStatus ? '已公开' : '未公开' }}
          </wd-tag>
        </wd-cell>
        <wd-cell title="引用 Agent" :value="detailData?.agentNames?.length ? detailData.agentNames.join('、') : String(detailData?.agentCount ?? 0)" />
        <wd-cell title="文档 / 分段" :value="`${detailData?.documentCount ?? 0} / ${detailData?.chunkCount ?? 0}`" />
        <wd-cell title="去重策略">
          <dict-tag v-if="detailData?.dedupConfig?.strategy != null" :type="DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY" :value="detailData.dedupConfig.strategy" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell v-if="detailData?.dedupConfig?.strategy !== KnowledgeDedupStrategyEnum.NONE" title="冲突动作">
          <dict-tag v-if="detailData?.dedupConfig?.action != null" :type="DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION" :value="detailData.dedupConfig.action" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <!-- 检索配置 -->
      <wd-cell-group title="检索" border>
        <wd-cell title="检索模式">
          <dict-tag v-if="detailData?.retrievalMode" :type="DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE" :value="detailData.retrievalMode" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="全文索引">
          <dict-tag
            v-if="detailData?.retrievalMode && detailData.retrievalMode !== KnowledgeRetrievalModeEnum.VECTOR"
            :type="DICT_TYPE.AI_KNOWLEDGE_SEARCH_INDEX_STATUS"
            :value="detailData.searchIndexStatus"
          />
          <text v-else>未使用</text>
        </wd-cell>
        <wd-cell title="向量模型" :value="detailData?.embeddingModelName || detailData?.embeddingModel || '-'" />
        <wd-cell title="重排模型" :value="getModelName(rerankModelList, detailData?.rerankModelId) || detailData?.rerankModel || '不使用重排'" />
        <wd-cell title="Top K" :value="detailData?.searchConfig?.topK ?? '-'" />
        <wd-cell v-if="detailData?.retrievalMode !== KnowledgeRetrievalModeEnum.KEYWORD" title="相似度阈值" :value="detailData?.searchConfig?.similarityThreshold ?? '-'" />
        <wd-cell title="相邻段数" :value="detailData?.searchConfig?.neighborChunkCount ?? '-'" />
        <wd-cell title="召回候选上限" :value="detailData?.searchConfig?.recallCandidateCount ?? '-'" />
        <template v-if="detailData?.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID">
          <wd-cell title="融合策略">
            <dict-tag v-if="detailData?.searchConfig?.fusionStrategy != null" :type="DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY" :value="detailData.searchConfig.fusionStrategy" />
            <text v-else>-</text>
          </wd-cell>
          <wd-cell
            v-if="detailData?.searchConfig?.fusionStrategy === KnowledgeFusionStrategyEnum.RRF"
            title="RRF K" :value="detailData?.searchConfig?.rrfK ?? '-'"
          />
          <wd-cell v-else title="向量权重" :value="detailData?.searchConfig?.denseWeight ?? '-'" />
        </template>
        <wd-cell v-if="detailData?.rerankModelId" title="重排候选数" :value="detailData?.searchConfig?.rerankCandidateCount ?? '-'" />
      </wd-cell-group>

      <!-- 解析配置 -->
      <wd-cell-group title="解析" border>
        <wd-cell title="解析引擎" :value="getParseEngineLabel()" />
        <wd-cell title="提取图片" :value="detailData?.parseConfig?.imageExtractEnabled ? '开' : '关'" />
        <wd-cell title="图片文字识别" :value="detailData?.parseConfig?.imageOcrEnabled ? '开' : '关'" />
        <wd-cell title="图片 OCR 模型" :value="getModelName(ocrModelList, detailData?.ocrModelId) || '-'" />
        <template v-if="detailData?.parseConfig?.engine === KnowledgeParseEngineEnum.DOCLING">
          <wd-cell title="扫描页 OCR" :value="detailData?.parseConfig?.ocrEnabled ? '开' : '关'" />
          <wd-cell title="表格结构识别" :value="detailData?.parseConfig?.tableStructureEnabled ? '开' : '关'" />
        </template>
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <template v-if="props.scene === 'my'">
          <wd-button class="flex-1" type="primary" variant="plain" @click="handleDocument">
            文档
          </wd-button>
          <wd-button class="flex-1" type="primary" variant="plain" @click="handleRetrieval">
            召回测试
          </wd-button>
          <wd-button class="flex-1" type="warning" @click="handleEdit">
            编辑
          </wd-button>
          <wd-button class="flex-1" type="danger" :loading="deleting" @click="handleDelete">
            删除
          </wd-button>
        </template>
        <wd-button
          v-else-if="props.scene === 'manager'"
          class="flex-1"
          :type="detailData?.publicStatus ? 'warning' : 'success'"
          @click="handlePublicStatus"
        >
          {{ detailData?.publicStatus ? '不公开' : '公开' }}
        </wd-button>
        <wd-button v-else class="flex-1" type="primary" @click="handleMyKnowledge">
          去个人管理
        </wd-button>
      </view>
    </view>
  </view>
</template>
