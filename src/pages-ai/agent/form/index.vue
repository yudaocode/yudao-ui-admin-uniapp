<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      :title="getTitle"
      :right-text="props.id ? '' : '智能创建'"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
      @click-right="openDraft"
    />

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <!-- 基本信息 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
        基本信息
      </view>
      <wd-cell-group border>
        <wd-form-item title="Agent 名称" title-width="200rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="64" clearable placeholder="请输入 Agent 名称" />
        </wd-form-item>
        <wd-form-item title="头像" title-width="200rpx" prop="avatar">
          <yd-upload-img v-model="formData.avatar" directory="ai/agent" />
        </wd-form-item>
        <yd-form-picker
          v-model="formData.category"
          label="分类"
          prop="category"
          :dict-type="DICT_TYPE.AI_AGENT_CATEGORY"
          placeholder="请选择分类"
        />
        <wd-form-item title="排序" title-width="200rpx" prop="sort">
          <wd-input-number v-model="formData.sort" :min="0" />
        </wd-form-item>
        <wd-form-item title="描述" title-width="200rpx" prop="description">
          <wd-textarea v-model="formData.description" :maxlength="500" show-word-limit clearable placeholder="请输入 Agent 描述" />
        </wd-form-item>
      </wd-cell-group>

      <!-- 模型 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
        模型
      </view>
      <wd-cell-group border>
        <yd-form-picker
          v-model="formData.providerId"
          label="模型供应商"
          prop="providerId"
          :columns="providerList"
          label-key="name"
          value-key="id"
          filterable
          placeholder="请选择模型供应商"
          @confirm="handleProviderChange"
        />
        <yd-form-picker
          v-model="formData.modelId"
          label="对话模型"
          prop="modelId"
          :columns="modelOptions"
          label-key="name"
          value-key="id"
          filterable
          placeholder="请选择对话模型"
        />
        <wd-form-item title="温度参数" title-width="200rpx" prop="temperature">
          <wd-input-number :model-value="formData.temperature ?? ''" allow-null :min="0" :max="2" :step="0.1" :precision="1" placeholder="默认" @update:model-value="value => formData.temperature = toFiniteNumber(value)" />
        </wd-form-item>
        <wd-form-item title="最大 Token" title-width="200rpx" prop="maxTokens">
          <wd-input-number :model-value="formData.maxTokens ?? ''" allow-null :min="1" :step="256" :precision="0" placeholder="默认" @update:model-value="value => formData.maxTokens = toFiniteNumber(value)" />
        </wd-form-item>
      </wd-cell-group>

      <!-- 对话设定 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
        对话设定
      </view>
      <wd-cell-group border>
        <wd-form-item title="系统指令" title-width="200rpx" prop="systemPrompt">
          <wd-textarea v-model="formData.systemPrompt" :maxlength="10000" auto-height clearable placeholder="请输入 Agent 系统指令" />
        </wd-form-item>
        <wd-form-item title="欢迎语" title-width="200rpx" prop="welcomeMessage">
          <wd-textarea v-model="formData.welcomeMessage" :maxlength="500" show-word-limit clearable placeholder="新会话中展示的欢迎语" />
        </wd-form-item>
        <wd-form-item title="预设问题" title-width="200rpx" prop="presetQuestions">
          <view class="w-full">
            <view
              v-for="(_, index) in formData.presetQuestions"
              :key="index"
              class="mb-12rpx flex items-center gap-12rpx"
            >
              <view class="min-w-0 flex-1 rounded-8rpx bg-[#f7f8fa] px-16rpx">
                <wd-input v-model="formData.presetQuestions![index]" :maxlength="100" no-border placeholder="请输入预设问题" />
              </view>
              <wd-icon name="delete" size="36rpx" color="#f56c6c" @click="formData.presetQuestions!.splice(index, 1)" />
            </view>
            <wd-button
              size="small"
              variant="plain"
              :disabled="(formData.presetQuestions?.length || 0) >= 5"
              @click="formData.presetQuestions!.push('')"
            >
              添加问题（最多 5 条）
            </wd-button>
          </view>
        </wd-form-item>
      </wd-cell-group>

      <!-- 能力 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
        能力
      </view>
      <wd-cell-group border>
        <wd-form-item title="启用 SKILL" title-width="200rpx" prop="skillEnabled" center>
          <wd-switch v-model="formData.skillEnabled" />
        </wd-form-item>
        <yd-form-picker
          v-model="formData.skillIds"
          label="关联 SKILL"
          prop="skillIds"
          type="checkbox"
          filterable
          :columns="skillList"
          label-key="name"
          value-key="id"
          :disabled="!formData.skillEnabled"
          placeholder="请选择 SKILL"
        />
        <wd-form-item title="启用 MCP" title-width="200rpx" prop="mcpEnabled" center>
          <wd-switch v-model="formData.mcpEnabled" />
        </wd-form-item>
        <yd-form-picker
          v-model="formData.mcpIds"
          label="关联 MCP"
          prop="mcpIds"
          type="checkbox"
          filterable
          :columns="mcpList"
          label-key="name"
          value-key="id"
          :disabled="!formData.mcpEnabled"
          placeholder="请选择 MCP"
        />
        <wd-form-item title="启用知识库" title-width="200rpx" prop="knowledgeEnabled" center>
          <wd-switch v-model="formData.knowledgeEnabled" />
        </wd-form-item>
        <yd-form-picker
          v-model="formData.knowledgeBaseIds"
          label="关联知识库"
          prop="knowledgeBaseIds"
          type="checkbox"
          filterable
          :columns="knowledgeList"
          label-key="name"
          value-key="id"
          :disabled="!formData.knowledgeEnabled"
          placeholder="请选择知识库"
        />
        <wd-form-item title="联网搜索" title-width="200rpx" prop="webSearchEnabled" center>
          <wd-switch v-model="formData.webSearchEnabled" />
        </wd-form-item>
        <wd-form-item title="长期记忆" title-width="200rpx" prop="memoryEnabled" center>
          <wd-switch v-model="formData.memoryEnabled" />
        </wd-form-item>
      </wd-cell-group>
    </wd-form>
    <view class="h-160rpx" />

    <!-- 底部保存按钮 -->
    <view class="yd-detail-footer">
      <wd-button type="primary" block :loading="formLoading" @click="handleSubmit">
        保存
      </wd-button>
    </view>

    <!-- 智能创建弹窗 -->
    <AgentDraftPopup ref="draftRef" @success="handleDraftSuccess" />
  </view>
</template>

<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { Agent, AgentDraft } from '@/api/ai/agent'
import type { AiModel } from '@/api/ai/model/model'
import type { ModelProvider } from '@/api/ai/model/provider'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onMounted, ref } from 'vue'
import { createAgentMy, getAgentMy, updateAgentMy } from '@/api/ai/agent'
import { getSimpleKnowledgeList } from '@/api/ai/knowledge/knowledge'
import { getMcpSimpleList } from '@/api/ai/mcp'
import { getModelSimpleList } from '@/api/ai/model/model'
import { getModelProviderSimpleList } from '@/api/ai/model/provider'
import { getSimpleSkillList } from '@/api/ai/skill'
import { delay, navigateBackPlus } from '@/utils'
import { AiModelTypeEnum, DICT_TYPE } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/format'
import { createFormSchema } from '@/utils/wot'
import AgentDraftPopup from '../components/agent-draft-popup.vue'

const props = defineProps<{
  id?: number | any
  draft?: string // 为 1 时进入页面即打开智能创建
}>()

interface ResourceItem { // 能力绑定的下拉项：SKILL、MCP、知识库
  id?: number
  name?: string
}

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const getTitle = computed(() => props.id ? '编辑 Agent' : '新增 Agent')
const formLoading = ref(false) // 表单提交状态
const formData = ref<Partial<Agent>>({
  name: undefined,
  avatar: undefined,
  description: undefined,
  category: 0,
  sort: 0,
  providerId: undefined,
  modelId: undefined,
  temperature: undefined,
  maxTokens: undefined,
  systemPrompt: undefined,
  welcomeMessage: undefined,
  presetQuestions: [],
  skillEnabled: false,
  skillIds: [],
  mcpEnabled: false,
  mcpIds: [],
  knowledgeEnabled: false,
  knowledgeBaseIds: [],
  webSearchEnabled: false,
  memoryEnabled: false,
}) // 表单数据
const formSchema = createFormSchema({
  name: [{ required: true, message: 'Agent 名称不能为空' }],
  category: [{ required: true, message: '分类不能为空' }],
  providerId: [{ required: true, message: '模型供应商不能为空' }],
  modelId: [{ required: true, message: '对话模型不能为空' }],
  presetQuestions: [{
    validator: (value) => {
      const questions = (value as string[] | undefined) || []
      const blankIndex = questions.findIndex(q => !q?.trim())
      if (blankIndex >= 0) {
        return `第 ${blankIndex + 1} 条预设问题不能为空，请填写或删除`
      }
      return questions.length <= 5 || '预设问题最多 5 条，请删除多余的问题'
    },
  }],
})
const formRef = ref<FormInstance>() // 表单组件引用
const draftRef = ref<InstanceType<typeof AgentDraftPopup>>() // 智能创建弹窗引用
const providerList = ref<ModelProvider[]>([]) // 模型供应商列表
const modelList = ref<AiModel[]>([]) // 对话模型列表
const modelOptions = computed(() => // 当前供应商下的对话模型
  formData.value.providerId ? modelList.value.filter(item => item.providerId === formData.value.providerId) : modelList.value,
)
const skillList = ref<ResourceItem[]>([]) // 可用 SKILL：本人的，或已公开且启用的
const mcpList = ref<ResourceItem[]>([]) // 可用 MCP
const knowledgeList = ref<ResourceItem[]>([]) // 可用知识库

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/agent/index')
}

/** 切换供应商：清空已选模型 */
function handleProviderChange() {
  formData.value.modelId = undefined
}

/** 打开智能创建 */
function openDraft() {
  if (!props.id) {
    draftRef.value?.open()
  }
}

/** 草稿生成成功：回填表单，保存前可继续修改 */
function handleDraftSuccess(draft: AgentDraft) {
  formData.value = { ...formData.value, ...draft, presetQuestions: draft.presetQuestions ?? [] }
  toast.success('草稿已填入表单，请检查后点击「保存」')
}

/** 加载下拉数据与详情 */
async function getDetail() {
  formLoading.value = true
  try {
    ;[providerList.value, modelList.value, skillList.value, mcpList.value, knowledgeList.value] = await Promise.all([
      getModelProviderSimpleList(),
      getModelSimpleList(AiModelTypeEnum.CHAT),
      getSimpleSkillList(),
      getMcpSimpleList(),
      getSimpleKnowledgeList(),
    ])
    if (props.id) {
      const data = await getAgentMy(Number(props.id))
      // 预设问题可能为空，列表编辑需要数组
      formData.value = { ...data, presetQuestions: data.presetQuestions ?? [] }
    }
  } finally {
    formLoading.value = false
  }
}

/** 提交表单 */
async function handleSubmit() {
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  formLoading.value = true
  try {
    if (props.id) {
      await updateAgentMy(formData.value as Agent)
      toast.success('修改成功')
    } else {
      await createAgentMy(formData.value as Agent)
      toast.success('新增成功')
    }
    uni.$emit('ai:agent:reload')
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
  if (!props.id && props.draft === '1') {
    openDraft()
  }
})
</script>
