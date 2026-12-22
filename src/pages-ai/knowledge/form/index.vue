<!-- 知识库新增和编辑表单 -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiKnowledgeSaveReqVO } from '@/api/ai/knowledge/knowledge'

import { computed, onMounted, ref } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createKnowledgeMy, getKnowledge, updateKnowledgeMy } from '@/api/ai/knowledge/knowledge'
import { getIntDictOptions, getStringDictOptions } from '@/hooks/useDict'
import ModelFormPicker from '@/pages-ai/model/model/components/model-form-picker.vue'
import { getDefaultDedupConfig, getDefaultParseConfig, getDefaultSearchConfig } from '@/pages-ai/utils'
import { delay, navigateBackPlus } from '@/utils'
import {
  AiModelTypeEnum,
  CommonStatusEnum,
  DICT_TYPE,
  KnowledgeDedupStrategyEnum,
  KnowledgeFusionStrategyEnum,
  KnowledgeParseEngineEnum,
  KnowledgeRetrievalModeEnum,
} from '@/utils/constants'
import { parseId } from '@/utils/id'
import { createFormSchema } from '@/utils/wot'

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
const title = computed(() => `${props.id ? '编辑' : '新增'}知识库`)
const activeTab = ref('basic')
const formLoading = ref(false)
const formData = ref<Partial<AiKnowledgeSaveReqVO>>({
  id: undefined,
  avatar: undefined,
  name: '',
  description: undefined,
  status: CommonStatusEnum.ENABLE,
  embeddingModelId: undefined,
  rerankModelId: undefined,
  ocrModelId: undefined,
  retrievalMode: KnowledgeRetrievalModeEnum.VECTOR,
  searchConfig: getDefaultSearchConfig(),
  parseConfig: getDefaultParseConfig(),
  dedupConfig: getDefaultDedupConfig(),
})
const formRef = ref<FormInstance>()

const needOcrModel = computed(() => !!(formData.value.parseConfig?.imageExtractEnabled && formData.value.parseConfig?.imageOcrEnabled))
const isKeyword = computed(() => formData.value.retrievalMode === KnowledgeRetrievalModeEnum.KEYWORD)
const isHybrid = computed(() => formData.value.retrievalMode === KnowledgeRetrievalModeEnum.HYBRID)
const isDocling = computed(() => formData.value.parseConfig?.engine === KnowledgeParseEngineEnum.DOCLING)

const formSchema = createFormSchema({
  name: [{ required: true, message: '请输入知识库名称' }, { max: 100, message: '知识库名称长度不能超过 100 个字符' }],
  status: [{ required: true, message: '请选择状态' }],
  embeddingModelId: [{ required: true, message: '请选择向量模型' }],
  ocrModelId: [{ validator: value => !(needOcrModel.value && !value) || '请选择图片 OCR 模型' }],
})

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/knowledge/index')
}

/** 字段所在页签，用于校验失败时自动切换 */
function getFieldTab(field: string) {
  if (['embeddingModelId', 'rerankModelId', 'retrievalMode'].includes(field) || field.startsWith('searchConfig')) {
    return 'search'
  }
  if (field === 'ocrModelId' || field.startsWith('parseConfig')) {
    return 'parse'
  }
  return 'basic'
}

/** 加载详情 */
async function getDetail() {
  if (props.id == null) {
    return
  }
  const id = parseId(props.id)
  if (!id) {
    return handleBack()
  }
  try {
    const data = await getKnowledge(id)
    // 历史数据的配置可能为空，整体回落到默认值，避免嵌套字段绑定报错
    formData.value = {
      ...data,
      searchConfig: data.searchConfig || getDefaultSearchConfig(),
      parseConfig: data.parseConfig || getDefaultParseConfig(),
      dedupConfig: data.dedupConfig || getDefaultDedupConfig(),
    }
  } catch (error) {
    handleBack()
    throw error
  }
}

/** 提交表单 */
async function handleSubmit() {
  if (props.id != null && !formData.value.id) {
    return
  }
  const { valid, errors } = await formRef.value!.validate()
  if (!valid) {
    if (errors?.[0]?.prop) {
      activeTab.value = getFieldTab(errors[0].prop)
    }
    return
  }
  formLoading.value = true
  try {
    if (formData.value.id) {
      await updateKnowledgeMy(formData.value as AiKnowledgeSaveReqVO)
      toast.success('修改成功')
    } else {
      await createKnowledgeMy(formData.value as AiKnowledgeSaveReqVO)
      toast.success('新增成功')
    }
    uni.$emit('ai:knowledge:reload')
    uni.$emit('ai:knowledge-detail:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(getDetail)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 页签 -->
    <view class="bg-white">
      <wd-tabs v-model="activeTab" shrink>
        <wd-tab title="基本信息" name="basic" />
        <wd-tab title="检索" name="search" />
        <wd-tab title="解析" name="parse" />
      </wd-tabs>
    </view>

    <!-- 表单区域 -->
    <view>
      <wd-form ref="formRef" :model="formData" :schema="formSchema">
        <!-- 基本信息 -->
        <view v-show="activeTab === 'basic'">
          <wd-cell-group border>
            <wd-form-item title="头像" title-width="220rpx" prop="avatar">
              <yd-upload-img v-model="formData.avatar" />
            </wd-form-item>
            <wd-form-item title="名称" title-width="220rpx" prop="name">
              <wd-input v-model="formData.name" clearable placeholder="请输入知识库名称" />
            </wd-form-item>
            <wd-form-item title="描述" title-width="220rpx" prop="description">
              <wd-textarea v-model="formData.description" clearable placeholder="请输入知识库描述" />
            </wd-form-item>
            <wd-form-item title="状态" title-width="220rpx" prop="status" center>
              <wd-radio-group v-model="formData.status" type="button">
                <wd-radio
                  v-for="dict in getIntDictOptions(DICT_TYPE.COMMON_STATUS)"
                  :key="dict.value"
                  :value="dict.value"
                >
                  {{ dict.label }}
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
          </wd-cell-group>
          <view class="px-32rpx pb-12rpx pt-28rpx text-26rpx text-[#999]">
            文档上传／排重：只影响之后的导入；导入预览和提交复查都读这份设置
          </view>
          <wd-cell-group border>
            <yd-form-picker
              v-model="formData.dedupConfig!.strategy"
              label="去重策略"
              label-width="220rpx"
              :dict-type="DICT_TYPE.AI_KNOWLEDGE_DEDUP_STRATEGY"
            />
            <yd-form-picker
              v-if="formData.dedupConfig!.strategy !== KnowledgeDedupStrategyEnum.NONE"
              v-model="formData.dedupConfig!.action"
              label="冲突动作"
              label-width="220rpx"
              :dict-type="DICT_TYPE.AI_KNOWLEDGE_DEDUP_ACTION"
            />
          </wd-cell-group>
        </view>

        <!-- 检索 -->
        <view v-show="activeTab === 'search'">
          <wd-cell-group border>
            <wd-form-item title="检索模式" title-width="220rpx" prop="retrievalMode">
              <wd-radio-group v-model="formData.retrievalMode" type="button">
                <wd-radio
                  v-for="item in getStringDictOptions(DICT_TYPE.AI_KNOWLEDGE_RETRIEVAL_MODE)"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.label }}
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
            <ModelFormPicker
              v-model="formData.embeddingModelId"
              label="向量模型"
              label-width="220rpx"
              prop="embeddingModelId"
              placeholder="请选择向量模型"
              clearable
              :model-type="AiModelTypeEnum.EMBEDDING"
            />
            <ModelFormPicker
              v-model="formData.rerankModelId"
              label="重排模型"
              label-width="220rpx"
              prop="rerankModelId"
              placeholder="不使用重排"
              clearable
              :model-type="AiModelTypeEnum.RERANK"
            />
            <wd-form-item title="Top K" title-width="220rpx" prop="searchConfig.topK">
              <wd-input-number v-model="formData.searchConfig!.topK" :min="1" :max="100" />
            </wd-form-item>
            <wd-form-item v-if="!isKeyword" title="相似度阈值" title-width="220rpx" prop="searchConfig.similarityThreshold">
              <wd-input-number
                v-model="formData.searchConfig!.similarityThreshold"
                :min="0" :max="1" :step="0.05" :precision="2"
              />
            </wd-form-item>
            <wd-form-item title="相邻段数" title-width="220rpx" prop="searchConfig.neighborChunkCount">
              <wd-input-number v-model="formData.searchConfig!.neighborChunkCount" :min="0" :max="3" />
            </wd-form-item>
            <wd-form-item title="召回候选上限" title-width="220rpx" prop="searchConfig.recallCandidateCount">
              <wd-input-number v-model="formData.searchConfig!.recallCandidateCount" :min="1" :max="500" />
            </wd-form-item>
            <template v-if="isHybrid">
              <yd-form-picker
                v-model="formData.searchConfig!.fusionStrategy"
                label="融合策略"
                label-width="220rpx"
                :dict-type="DICT_TYPE.AI_KNOWLEDGE_FUSION_STRATEGY"
              />
              <wd-form-item
                v-if="formData.searchConfig!.fusionStrategy === KnowledgeFusionStrategyEnum.RRF"
                title="RRF K" title-width="220rpx" prop="searchConfig.rrfK"
              >
                <wd-input-number v-model="formData.searchConfig!.rrfK" :min="1" :max="200" />
              </wd-form-item>
              <wd-form-item v-else title="向量权重" title-width="220rpx" prop="searchConfig.denseWeight">
                <wd-input-number
                  v-model="formData.searchConfig!.denseWeight"
                  :min="0" :max="1" :step="0.1" :precision="2"
                />
              </wd-form-item>
            </template>
            <wd-form-item v-if="formData.rerankModelId" title="重排候选数" title-width="220rpx" prop="searchConfig.rerankCandidateCount">
              <wd-input-number v-model="formData.searchConfig!.rerankCandidateCount" :min="1" :max="200" />
            </wd-form-item>
          </wd-cell-group>
          <view class="px-32rpx py-20rpx text-24rpx text-[#999]">
            相似度阈值 0 为不过滤；相邻段数为命中分段的前后各 N 段；召回候选上限为每路召回的候选上限
          </view>
        </view>

        <!-- 解析 -->
        <view v-show="activeTab === 'parse'">
          <wd-cell-group border>
            <wd-form-item title="解析引擎" title-width="220rpx" prop="parseConfig.engine">
              <wd-radio-group v-model="formData.parseConfig!.engine" type="button">
                <wd-radio
                  v-for="item in getIntDictOptions(DICT_TYPE.AI_KNOWLEDGE_PARSE_ENGINE)"
                  :key="item.value"
                  :value="item.value"
                >
                  {{ item.value === KnowledgeParseEngineEnum.BUILTIN ? 'Tika' : item.label }}
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
            <wd-form-item title="提取图片" title-width="220rpx" prop="parseConfig.imageExtractEnabled" center>
              <wd-switch v-model="formData.parseConfig!.imageExtractEnabled" />
            </wd-form-item>
            <wd-form-item title="图片文字识别" title-width="220rpx" prop="parseConfig.imageOcrEnabled" center>
              <wd-switch
                v-model="formData.parseConfig!.imageOcrEnabled"
                :disabled="!formData.parseConfig!.imageExtractEnabled"
              />
            </wd-form-item>
            <ModelFormPicker
              v-model="formData.ocrModelId"
              label="图片 OCR 模型"
              label-width="220rpx"
              prop="ocrModelId"
              placeholder="请选择图片 OCR 模型"
              clearable
              :disabled="!needOcrModel"
              :model-type="AiModelTypeEnum.OCR"
            />
            <template v-if="isDocling">
              <wd-form-item title="扫描页 OCR" title-width="220rpx" prop="parseConfig.ocrEnabled" center>
                <wd-switch v-model="formData.parseConfig!.ocrEnabled" />
              </wd-form-item>
              <wd-form-item title="表格结构识别" title-width="220rpx" prop="parseConfig.tableStructureEnabled" center>
                <wd-switch v-model="formData.parseConfig!.tableStructureEnabled" />
              </wd-form-item>
            </template>
          </wd-cell-group>
          <view class="px-32rpx py-20rpx text-24rpx text-[#999] leading-38rpx">
            Tika：直接读取文档正文，无需独立服务；PDF 内图片可由 PDFBox 提取。Docling：独立解析服务，可配置扫描页 OCR 与表格结构识别；服务地址、超时等由部署配置管理。图片文字识别会对提取出的图片调用 OCR 模型。
          </view>
        </view>
      </wd-form>
    </view>

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>
  </view>
</template>
