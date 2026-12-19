<!-- 知识库文档导入和分段规则修改表单 -->
<script lang="ts" setup>
import type { DocumentImportForm } from './modules/types'
import type { AiKnowledgeDocumentRespVO } from '@/api/ai/knowledge/document'
import type { AiKnowledgeRespVO } from '@/api/ai/knowledge/knowledge'

import { computed, onMounted, ref } from 'vue'

import { getKnowledgeDocument } from '@/api/ai/knowledge/document'
import { getKnowledge } from '@/api/ai/knowledge/knowledge'
import { navigateBackPlus } from '@/utils'
import { KnowledgeChunkStrategyEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'

import ProcessStep from './modules/process-step.vue'
import SplitStep from './modules/split-step.vue'
import UploadStep from './modules/upload-step.vue'

const props = defineProps<{
  id?: number | any // 修改的文档编号：只改分段规则
  knowledgeId?: number | any // 新增时所属知识库编号
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const steps = [{ title: '导入来源' }, { title: '导入规则' }, { title: '提交导入' }]
const currentStep = ref(0)
const knowledge = ref<AiKnowledgeRespVO>() // 知识库，用于只读展示解析设置
const title = computed(() => formData.value.id ? '修改文档分段规则' : '导入知识库文档')
const formData = ref<DocumentImportForm>({
  knowledgeId: props.knowledgeId ? parseId(props.knowledgeId) : undefined, // 知识库编号
  id: undefined, // 修改的文档编号
  chunkStrategy: KnowledgeChunkStrategyEnum.AUTO, // 分段方式
  chunkMaxTokens: 500, // 分段最大 token 数
  chunkOverlapTokens: undefined, // 分段重叠 token 数，留空按切分器默认值
  delimiter: undefined, // 分隔符
  chunkRegex: undefined, // 分段正则
  chunkModelId: undefined, // 智能分段模型
  documentIds: [], // 提交后实际导入的文档编号
  importItems: [], // 提交后每个文件的导入结果
  list: [], // 待导入的文件列表
})

/** 切换到下一步 */
function goToNextStep() {
  if (currentStep.value < steps.length - 1) {
    currentStep.value++
  }
}

/** 切换到上一步 */
function goToPrevStep() {
  if (currentStep.value > 0) {
    currentStep.value--
  }
}

/** 返回文档列表 */
function handleBack() {
  const knowledgeId = formData.value.knowledgeId
  navigateBackPlus(`/pages-ai/knowledge/document/index${knowledgeId ? `?knowledgeId=${knowledgeId}` : ''}`)
}

/** 完成：刷新文档列表后返回 */
function handleComplete() {
  uni.$emit('ai1:knowledge-document:reload')
  uni.$emit('ai1:knowledge-document:detail-reload')
  handleBack()
}

/** 加载文档详情和解析设置 */
async function initData() {
  // 【修改场景】只改分段规则
  if (props.id != null) {
    const id = parseId(props.id)
    if (!id) {
      return handleBack()
    }
    let document: AiKnowledgeDocumentRespVO
    try {
      document = await getKnowledgeDocument(id)
    } catch (error) {
      handleBack()
      throw error
    }
    Object.assign(formData.value, {
      id: document.id,
      knowledgeId: document.knowledgeId,
      chunkStrategy: document.chunkStrategy ?? KnowledgeChunkStrategyEnum.AUTO,
      chunkMaxTokens: document.chunkMaxTokens ?? 500,
      chunkOverlapTokens: document.chunkOverlapTokens,
      delimiter: document.delimiter,
      chunkRegex: document.chunkRegex,
      chunkModelId: document.chunkModelId,
    })
    formData.value.list = [{ id: document.id, name: document.name, url: document.url as string, source: document.source }]
    goToNextStep()
  }
  // 解析设置只读展示
  if (formData.value.knowledgeId) {
    knowledge.value = await getKnowledge(formData.value.knowledgeId)
  }
}

/** 初始化 */
onMounted(initData)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      :title="title"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 步骤条 -->
    <view class="bg-white px-24rpx py-20rpx">
      <wd-steps :active="currentStep" align-center>
        <wd-step v-for="step in steps" :key="step.title" :title="step.title" />
      </wd-steps>
    </view>

    <!-- 第一步：导入来源 -->
    <UploadStep v-if="currentStep === 0" v-model="formData" @next="goToNextStep" />
    <!-- 第二步：导入规则 -->
    <SplitStep
      v-else-if="currentStep === 1"
      v-model="formData"
      :knowledge="knowledge"
      @prev="goToPrevStep"
      @next="goToNextStep"
    />
    <!-- 第三步：提交导入 -->
    <ProcessStep v-else-if="currentStep === 2" :model-value="formData" @complete="handleComplete" />
  </view>
</template>
