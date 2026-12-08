<template>
  <view class="p-24rpx">
    <!-- 分段规则 -->
    <view class="mb-12rpx flex items-center justify-between">
      <text class="text-30rpx text-[#333] font-semibold">分段规则</text>
      <wd-button size="small" variant="plain" :loading="splitLoading" @click="handleAutoSegment">
        预览分段
      </wd-button>
    </view>
    <view class="mb-16rpx text-22rpx text-[#999]">
      规则随本次导入的文档逐个保存，之后可在文档列表里单独修改。
    </view>
    <wd-form ref="ruleFormRef" :model="formData" :schema="ruleSchema">
      <wd-cell-group border>
        <wd-form-item title="分段方式" title-width="200rpx" prop="chunkStrategy">
          <wd-radio-group v-model="formData.chunkStrategy" type="button">
            <wd-radio
              v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_CHUNK_STRATEGY)"
              :key="item.value"
              :value="item.value"
            >
              {{ item.label }}
            </wd-radio>
          </wd-radio-group>
        </wd-form-item>
        <wd-form-item
          v-if="formData.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER"
          title="分隔符" title-width="200rpx" prop="delimiter"
        >
          <wd-input v-model="formData.delimiter" :maxlength="255" clearable placeholder="请输入分隔符" />
          <view class="mt-8rpx flex flex-wrap gap-12rpx">
            <wd-button
              v-for="item in KnowledgeDelimiterPresets"
              :key="item.label"
              size="small"
              variant="plain"
              @click="formData.delimiter = item.value"
            >
              {{ item.label }}
            </wd-button>
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            填写一个字面分隔符，超长段继续按 Token 上限切分；当前：{{ JSON.stringify(formData.delimiter ?? '') }}
          </view>
        </wd-form-item>
        <wd-form-item
          v-if="formData.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX"
          title="正则表达式" title-width="200rpx" prop="chunkRegex"
        >
          <wd-input v-model="formData.chunkRegex" :maxlength="200" show-word-limit clearable placeholder="请输入正则表达式" />
          <view class="mt-8rpx flex flex-wrap gap-12rpx">
            <wd-button
              v-for="item in KnowledgeRegexPresets"
              :key="item.label"
              size="small"
              variant="plain"
              @click="formData.chunkRegex = item.value"
            >
              {{ item.label }}
            </wd-button>
          </view>
          <view class="mt-8rpx text-22rpx text-[#999]">
            RE2 语法，匹配处作为新段开头并保留匹配文字
          </view>
        </wd-form-item>
        <template v-if="formData.chunkStrategy === KnowledgeChunkStrategyEnum.SMART">
          <ModelFormPicker
            v-model="formData.chunkModelId"
            label="分段模型"
            label-width="200rpx"
            prop="chunkModelId"
            placeholder="请选择对话模型"
            :model-type="AiModelTypeEnum.CHAT"
          />
          <view class="bg-white px-32rpx pb-16rpx text-22rpx text-[#999]">
            模型只返回分段边界，正文从原文截取；失败时文档标为失败，可改用自动分段重试。
            <text v-if="smartEstimatedCalls !== undefined" class="text-[#fa8c16]">
              预计调用模型 {{ smartEstimatedCalls }} 次（当前文件）。调用按所选模型计费，点击“预览分段”或重新分段会再次调用。
            </text>
          </view>
        </template>
        <wd-form-item title="Token 上限" title-width="200rpx" prop="chunkMaxTokens">
          <wd-input-number v-model="formData.chunkMaxTokens" :min="1" :max="100000" />
        </wd-form-item>
        <wd-form-item title="分段重叠" title-width="200rpx" prop="chunkOverlapTokens">
          <wd-input-number
            :model-value="formData.chunkOverlapTokens ?? ''"
            allow-null
            placeholder="默认"
            :min="0"
            :max="Math.max(0, (formData.chunkMaxTokens || 1) - 1)"
            @update:model-value="value => formData.chunkOverlapTokens = toFiniteNumber(value)"
          />
          <view class="mt-8rpx text-22rpx text-[#999]">
            留空按切分器默认值
          </view>
        </wd-form-item>
      </wd-cell-group>
    </wd-form>

    <!-- 解析设置（只读） -->
    <view v-if="knowledge" class="mt-16rpx rounded-12rpx bg-[#f7f8fa] px-20rpx py-16rpx text-24rpx text-[#666] leading-38rpx">
      解析设置（只读，来自知识库）：{{ parseSummary }}
      <view class="text-22rpx text-[#999]">
        {{ parseEngineTip }}
      </view>
    </view>

    <!-- 分段预览 -->
    <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
      <view class="mb-16rpx text-30rpx text-[#333] font-semibold">
        分段预览
      </view>
      <view
        v-if="formData.list.length"
        class="mb-16rpx flex items-center rounded-12rpx bg-[#f7f8fa] px-20rpx py-16rpx"
        @click="fileSheetVisible = true"
      >
        <wd-icon name="file" size="32rpx" color="#f5222d" />
        <text class="ml-8rpx min-w-0 flex-1 break-all text-26rpx text-[#333]">
          {{ currentFile?.name || '请选择文件' }}
          <text v-if="currentFile?.chunks" class="text-22rpx text-[#999]">（{{ currentFile.chunks.length }}个分段）</text>
        </text>
        <wd-icon name="arrow-down" size="28rpx" color="#999" />
      </view>
      <view v-else class="mb-16rpx text-26rpx text-[#999]">
        暂无文件
      </view>
      <view v-if="splitLoading" class="py-60rpx text-center text-26rpx text-[#999]">
        正在加载分段内容...
      </view>
      <template v-else-if="currentFile?.chunks?.length">
        <view
          v-for="(chunk, index) in currentFile.chunks"
          :key="index"
          class="mb-16rpx rounded-12rpx bg-[#f8fafc] p-20rpx last:mb-0"
        >
          <view class="mb-8rpx text-22rpx text-[#999]">
            分段-{{ index + 1 }} · {{ chunk.contentLength || 0 }} 字符数 · {{ chunk.tokens || 0 }} Token
          </view>
          <text class="whitespace-pre-wrap break-all text-26rpx text-[#333] leading-42rpx">{{ chunk.content }}</text>
        </view>
      </template>
      <view v-else class="py-60rpx text-center text-26rpx text-[#999]">
        暂无预览内容
      </view>
    </view>

    <!-- 底部按钮 -->
    <view class="mt-32rpx flex gap-20rpx">
      <wd-button v-if="!formData.id" class="flex-1" variant="plain" @click="emit('prev')">
        上一步
      </wd-button>
      <wd-button class="flex-1" type="primary" :loading="submitLoading" @click="handleSave">
        保存并处理
      </wd-button>
    </view>

    <!-- 预览文件选择 -->
    <wd-action-sheet
      v-model="fileSheetVisible"
      :actions="fileActions"
      cancel-text="取消"
      @select="handleSelectFile"
    />

    <!-- 导入预览：重复文件处理 -->
    <wd-popup
      v-model="previewVisible"
      position="bottom"
      closable
      root-portal
      custom-style="max-height: 85vh; border-radius: 24rpx 24rpx 0 0;"
    >
      <view class="max-h-85vh flex flex-col overflow-hidden">
        <view class="shrink-0 px-32rpx pb-12rpx pt-32rpx text-30rpx text-[#333] font-semibold">
          导入预览 · 重复文件
        </view>
        <scroll-view scroll-y class="min-h-0 flex-1">
          <view class="px-32rpx pb-24rpx">
            <view v-if="previewChanged" class="mb-16rpx rounded-12rpx bg-[#fff7e6] p-20rpx text-24rpx text-[#fa8c16] leading-38rpx">
              提交时发现以下文件的判重结果或知识库的去重设置已变化，这些文件尚未导入。请按最新结果重新确认。
              <text v-if="formData.documentIds.length">
                其余文件已按原结果处理，其中 {{ formData.documentIds.length }} 个已导入，不会重复提交。
              </text>
            </view>
            <view class="mb-16rpx text-24rpx text-[#666] leading-38rpx">
              当前去重设置：{{ dedupSummary }}。每个文件的处理由知识库的冲突动作决定，如需调整请到“知识库 › 基本信息 › 文档上传／排重”修改。
            </view>
            <view class="mb-16rpx flex flex-wrap gap-12rpx">
              <wd-tag
                v-for="(count, key) in previewCounts"
                :key="key"
                :type="KnowledgeImportResultOptions[Number(key)]?.type"
                variant="light"
              >
                {{ KnowledgeImportResultOptions[Number(key)]?.label }} {{ count }}
              </wd-tag>
            </view>
            <view
              v-for="(item, index) in previewList"
              :key="`${item.url}-${index}`"
              class="mb-16rpx rounded-12rpx bg-[#f7f8fa] p-20rpx"
            >
              <view class="mb-8rpx flex items-start justify-between gap-12rpx">
                <text class="min-w-0 flex-1 break-all text-26rpx text-[#333]">{{ item.name }}</text>
                <wd-tag :type="KnowledgeImportResultOptions[item.result]?.type" variant="light">
                  {{ KnowledgeImportResultOptions[item.result]?.label }}
                </wd-tag>
              </view>
              <view class="text-22rpx text-[#999]">
                <text v-if="item.matchedDocumentName">旧文档：{{ item.matchedDocumentName }}；</text>{{ item.message }}
              </view>
            </view>
            <view v-if="hasReject" class="text-22rpx text-[#f5222d]">
              冲突动作为“拒绝”：移除重复文件后才能提交。
            </view>
          </view>
        </scroll-view>
        <view class="flex shrink-0 flex-col gap-16rpx px-32rpx pb-40rpx pt-16rpx">
          <wd-button v-if="hasReject" block type="primary" @click="removeRejected">
            移除重复项
          </wd-button>
          <wd-button v-else block type="primary" :loading="submitLoading" @click="doCreate">
            确认提交
          </wd-button>
          <wd-button v-if="previewChanged && formData.importItems.length" block variant="plain" @click="skipChanged">
            不导入这些文件，查看已处理结果
          </wd-button>
          <wd-button block variant="plain" @click="previewVisible = false">
            取消
          </wd-button>
        </view>
      </view>
    </wd-popup>
  </view>
</template>

<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { DocumentImportFile, DocumentImportForm } from './types'
import type { AiKnowledgeDocumentImportPreviewRespVO } from '@/api/ai1/knowledge/document'
import type { AiKnowledgeRespVO } from '@/api/ai1/knowledge/knowledge'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref, watch } from 'vue'
import { estimateSplitCalls, splitContent } from '@/api/ai1/knowledge/chunk'
import {
  createKnowledgeDocumentList,
  previewKnowledgeDocumentImport,
  rechunkKnowledgeDocument,
  updateKnowledgeDocument,
} from '@/api/ai1/knowledge/document'
import { getDictLabel, getIntDictOptions } from '@/hooks/useDict'
import ModelFormPicker from '@/pages-ai1/model/model/components/model-form-picker.vue'
import { AiModelTypeEnum, DICT_TYPE } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'
import {
  getDefaultParseConfig,
  KnowledgeChunkStrategyEnum,
  KnowledgeDelimiterPresets,
  KnowledgeImportResultEnum,
  KnowledgeImportResultOptions,
  KnowledgeParseEngineEnum,
  KnowledgeRegexPresets,
} from '../../../constants'

const props = defineProps<{
  knowledge?: AiKnowledgeRespVO // 知识库，用于只读展示解析设置
}>()

const emit = defineEmits<{
  prev: []
  next: []
}>()

const formData = defineModel<DocumentImportForm>({ required: true }) // 导入表单

const toast = useToast()
const ruleFormRef = ref<FormInstance>() // 分段规则表单
const splitLoading = ref(false) // 分段加载状态
const submitLoading = ref(false) // 提交按钮加载状态
const currentIndex = ref(0) // 当前预览文件下标
const previewVisible = ref(false) // 导入预览弹窗
const previewList = ref<AiKnowledgeDocumentImportPreviewRespVO[]>([]) // 最近一次导入预览的结果，与 list 顺序一一对应
const previewChanged = ref(false) // 是否因提交时结果变化而重新预览
const smartEstimatedCalls = ref<number>() // 智能分段预计调用模型次数

const fileSheetVisible = ref(false) // 预览文件选择面板

const currentFile = computed<DocumentImportFile | undefined>(() => formData.value.list[currentIndex.value]) // 当前预览文件
const fileActions = computed(() => formData.value.list.map((file, index) => ({ // 预览文件选项
  name: file.chunks ? `${file.name}（${file.chunks.length}个分段）` : file.name,
  value: index,
})))

const ruleSchema = createFormSchema({
  chunkMaxTokens: [{ required: true, message: '请输入 Token 上限' }],
  delimiter: [{ required: () => formData.value.chunkStrategy === KnowledgeChunkStrategyEnum.DELIMITER, message: '请输入分隔符' }],
  chunkRegex: [
    { required: () => formData.value.chunkStrategy === KnowledgeChunkStrategyEnum.REGEX, message: '请输入正则表达式' },
    { max: 200, message: '正则表达式最长 200 字符' },
  ],
  chunkModelId: [{ required: () => formData.value.chunkStrategy === KnowledgeChunkStrategyEnum.SMART, message: '请选择分段模型' }],
  chunkOverlapTokens: [{ // 与后端一致：0 ≤ 分段重叠 < Token 上限
    validator: value => !(value != null && value !== '' && Number(value) >= Number(formData.value.chunkMaxTokens)) || '分段重叠必须小于 Token 上限',
  }],
})

const parseSummary = computed(() => { // 解析设置只读摘要：未配置的字段按默认值展示，与后端缺省一致
  const config = { ...getDefaultParseConfig(), ...props.knowledge?.parseConfig }
  const parts = [config.engine === KnowledgeParseEngineEnum.DOCLING ? 'Docling' : 'Tika']
  if (config.engine === KnowledgeParseEngineEnum.DOCLING) {
    parts.push(`扫描页 OCR ${config.ocrEnabled ? '开' : '关'}`)
    parts.push(`表格结构识别 ${config.tableStructureEnabled ? '开' : '关'}`)
  }
  parts.push(`提取图片 ${config.imageExtractEnabled ? '开' : '关'}`)
  if (config.imageExtractEnabled) {
    parts.push(`图片文字识别 ${config.imageOcrEnabled ? '开' : '关'}`)
  }
  return parts.join(' · ')
})
const parseEngineTip = computed(() => (props.knowledge?.parseConfig?.engine ?? getDefaultParseConfig().engine) === KnowledgeParseEngineEnum.DOCLING
  ? 'Docling：独立解析服务，可配置扫描页 OCR 与表格结构识别'
  : 'Tika：直接读取文档正文，无需独立服务；PDF 内图片可由 PDFBox 提取') // 解析引擎说明
const dedupSummary = computed(() => { // 以本次预览实际使用的设置为准（进入页面后设置可能被修改）
  const config = props.knowledge?.dedupConfig
  const preview = previewList.value[0]
  const strategy = getDictLabel(DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY, preview?.dedupStrategy ?? config?.strategy)
  const action = getDictLabel(DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION, preview?.dedupAction ?? config?.action)
  return `${strategy || '按内容'} + ${action || '拒绝'}`
})
const previewCounts = computed(() => { // 导入预览各结果数量
  const counts: Record<string, number> = {}
  previewList.value.forEach((item) => {
    counts[item.result] = (counts[item.result] || 0) + 1
  })
  return counts
})
const hasReject = computed(() => previewList.value.some(item => item.result === KnowledgeImportResultEnum.REJECT)) // 是否存在被拒绝的文件

/** 当前分段规则 */
function getRule() {
  const strategy = formData.value.chunkStrategy
  return {
    chunkStrategy: strategy,
    chunkMaxTokens: Number(formData.value.chunkMaxTokens),
    chunkOverlapTokens: formData.value.chunkOverlapTokens ?? undefined,
    delimiter: strategy === KnowledgeChunkStrategyEnum.DELIMITER ? formData.value.delimiter : undefined,
    chunkRegex: strategy === KnowledgeChunkStrategyEnum.REGEX ? formData.value.chunkRegex : undefined,
    chunkModelId: strategy === KnowledgeChunkStrategyEnum.SMART ? formData.value.chunkModelId : undefined,
  }
}

/** 智能分段预计调用模型次数：只解析、不调用模型；非智能分段或失败时不展示 */
async function loadSmartEstimate() {
  const file = currentFile.value
  if (formData.value.chunkStrategy !== KnowledgeChunkStrategyEnum.SMART || !formData.value.chunkModelId || !file?.url) {
    smartEstimatedCalls.value = undefined
    return
  }
  try {
    const resp = await estimateSplitCalls({ knowledgeId: formData.value.knowledgeId!, url: file.url, ...getRule() })
    smartEstimatedCalls.value = resp?.estimatedModelCalls
  } catch {
    // 预估失败不影响导入，只是不展示预估次数
    smartEstimatedCalls.value = undefined
  }
}

/** 规则或当前文件变化时，重新预估智能分段调用次数 */
watch(() => [
  formData.value.chunkStrategy,
  formData.value.chunkModelId,
  formData.value.chunkMaxTokens,
  currentFile.value?.url,
], loadSmartEstimate)

/** 获取文件分段预览 */
async function loadSplitContent(file?: DocumentImportFile) {
  if (!file?.url) {
    toast.warning('文件 URL 不存在')
    return
  }
  const { valid } = await ruleFormRef.value!.validate()
  if (!valid) {
    return
  }
  splitLoading.value = true
  try {
    file.chunks = await splitContent({ knowledgeId: formData.value.knowledgeId!, url: file.url, ...getRule() })
  } catch (error) {
    console.error('获取分段内容失败:', file, error)
  } finally {
    splitLoading.value = false
  }
}

/** 切换预览文件 */
function handleSelectFile({ item }: { item: { value: number } }) {
  currentIndex.value = item.value
  loadSplitContent(currentFile.value)
}

/** 预览分段 */
function handleAutoSegment() {
  if (!currentFile.value) {
    toast.warning('请先选择文件')
    return
  }
  loadSplitContent(currentFile.value)
}

/** 提交给后端的导入文件列表：不带前端预览用的分段，只取后端字段 */
function getImportList() {
  return formData.value.list.map(({ name, url, source, fileSize }) => ({ name, url, source, fileSize }))
}

/** 导入预览：结果与 list 顺序一一对应，提交时作为预期带回 */
async function loadPreview() {
  const preview = await previewKnowledgeDocumentImport({
    knowledgeId: formData.value.knowledgeId!,
    list: getImportList(),
  })
  previewList.value = preview || []
}

/**
 * 提交新增：带上本次预览展示的去重设置、每个文件的处理结果与命中的旧文档，后端在提交时复查并核对
 *
 * 与预览不一致的文件（changed）不会导入：其余文件的结果先记下，只对变化的文件重新预览，由用户再次确认
 */
async function doCreate() {
  submitLoading.value = true
  try {
    const resp = await createKnowledgeDocumentList({
      knowledgeId: formData.value.knowledgeId!,
      ...getRule(),
      expectedDedupStrategy: previewList.value[0]?.dedupStrategy,
      expectedDedupAction: previewList.value[0]?.dedupAction,
      list: getImportList().map((item, index) => ({
        ...item,
        expectedResult: previewList.value[index]?.result,
        expectedMatchedDocumentId: previewList.value[index]?.matchedDocumentId,
      })),
    })
    // 1. 记下已有定论的文件：已导入的不会再次提交
    const items = resp?.items || []
    formData.value.documentIds = [...formData.value.documentIds, ...(resp?.ids || [])]
    formData.value.importItems = [...formData.value.importItems, ...items.filter(item => !item.changed)]
    // 2. 没有变化：进入下一步
    if (!items.some(item => item.changed)) {
      previewVisible.value = false
      previewChanged.value = false
      emit('next')
      return
    }
    // 3. 有变化：待导入列表只保留变化的文件，重新预览后回到导入预览弹窗确认
    formData.value.list = formData.value.list.filter((_, index) => items[index]?.changed)
    currentIndex.value = 0
    await loadPreview()
    previewChanged.value = true
    previewVisible.value = true
  } catch (error) {
    console.error('保存失败:', formData.value, error)
  } finally {
    submitLoading.value = false
  }
}

/** 放弃结果有变化的文件：不再导入它们，查看其余文件的处理结果 */
function skipChanged() {
  formData.value.importItems = [
    ...formData.value.importItems,
    ...formData.value.list.map(file => ({
      name: file.name,
      result: KnowledgeImportResultEnum.CONFLICT,
      message: '判重结果已变化，未重新确认，未导入',
    })),
  ]
  previewVisible.value = false
  previewChanged.value = false
  emit('next')
}

/** 移除被拒绝的重复文件（预览结果与提交列表顺序一一对应） */
function removeRejected() {
  const rejectedIndexes = new Set<number>()
  previewList.value.forEach((item, index) => {
    if (item.result === KnowledgeImportResultEnum.REJECT) {
      rejectedIndexes.add(index)
    }
  })
  formData.value.list = formData.value.list.filter((_, index) => !rejectedIndexes.has(index))
  previewList.value = previewList.value.filter((_, index) => !rejectedIndexes.has(index))
  currentIndex.value = 0
  if (!formData.value.list.length) {
    previewVisible.value = false
    toast.warning('没有可导入的文件，请返回上一步重新添加')
    return
  }
  if (!previewList.value.some(item => item.result !== KnowledgeImportResultEnum.IMPORT)) {
    previewVisible.value = false
  }
}

/** 保存并处理 */
async function handleSave() {
  const { valid } = await ruleFormRef.value!.validate()
  if (!valid) {
    return
  }
  submitLoading.value = true
  try {
    if (formData.value.id) {
      // 修改场景：保存规则后重新分段（update 不会自动重切）
      await updateKnowledgeDocument({ id: formData.value.id, ...getRule() })
      await rechunkKnowledgeDocument(formData.value.id)
      formData.value.documentIds = [formData.value.id]
      emit('next')
      return
    }
    // 新增场景：先按去重配置做导入预览
    await loadPreview()
    previewChanged.value = false
    if (previewList.value.some(item => item.result !== KnowledgeImportResultEnum.IMPORT)) {
      previewVisible.value = true
      return
    }
    submitLoading.value = false
    await doCreate()
  } catch (error) {
    console.error('保存失败:', formData.value, error)
  } finally {
    submitLoading.value = false
  }
}

/** 初始化：默认预览第一个文件 */
onMounted(() => {
  if (currentFile.value) {
    loadSplitContent(currentFile.value)
  }
})
</script>
