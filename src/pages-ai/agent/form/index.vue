<!-- Agent 编排台：新增、编辑【我的】Agent -->
<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { AiAgentA2aConfig, AiAgentDraftRespVO, AiAgentRespVO, AiAgentSaveReqVO } from '@/api/ai/agent'
import type { AiMcpRespVO } from '@/api/ai/mcp'
import type { AiSandboxConfigRespVO } from '@/api/ai/sandbox'
import type { AiToolRespVO } from '@/api/ai/tool'
import type { AiWorkflowRespVO } from '@/api/ai/workflow'

import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { createAgentMy, generateAgentDraft, getAgentMy, getSimpleAgentList, updateAgentMy } from '@/api/ai/agent'
import { getSimpleMcpList } from '@/api/ai/mcp'
import { getUsableSandboxConfigSimpleList } from '@/api/ai/sandbox'
import { getSimpleToolList } from '@/api/ai/tool'
import { getSimpleWorkflowList } from '@/api/ai/workflow'
import KnowledgeFormPicker from '@/pages-ai/knowledge/components/knowledge-form-picker.vue'
import ModelFormPicker from '@/pages-ai/model/model/components/model-form-picker.vue'
import ModelProviderFormPicker from '@/pages-ai/model/provider/components/model-provider-form-picker.vue'
import SkillFormPicker from '@/pages-ai/skill/components/skill-form-picker.vue'
import { useUserStore } from '@/store/user'
import { delay, navigateBackPlus } from '@/utils'
import { AiA2aTypeEnum, AiAgentModeEnum, AiModelTypeEnum, AiToolChoiceStrategyEnum, CommonStatusEnum, DICT_TYPE } from '@/utils/constants'
import { parseId } from '@/utils/id'
import { toFiniteNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

import AgentA2aConfig from './modules/agent-a2a-config.vue'
import AgentAdvancedPopup from './modules/agent-advanced-popup.vue'
import AgentArchitecturePopup from './modules/agent-architecture-popup.vue'
import AgentDraftPopup from './modules/agent-draft-popup.vue'
import AgentResourceCard from './modules/agent-resource-card.vue'

const props = defineProps<{
  id?: number | any
  draft?: string // 为 1 时进入页面即打开智能创建
  agentMode?: string // 新增时的智能体类型，参见 AiAgentModeEnum；缺省为本地 ReAct
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const userStore = useUserStore()
const title = computed(() => props.id ? '编排 Agent' : '新建 Agent')
const createAgentMode = !props.id && Number(props.agentMode) === AiAgentModeEnum.A2A
  ? AiAgentModeEnum.A2A
  : AiAgentModeEnum.LOCAL // 新增时的智能体类型：由列表页指定；编辑时以后端为准
const formLoading = ref(false)
const formData = ref<Partial<AiAgentSaveReqVO>>({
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
  toolEnabled: false,
  toolIds: [],
  workflowEnabled: false,
  workflowIds: [],
  knowledgeEnabled: false,
  knowledgeBaseIds: [],
  webSearchEnabled: false,
  memoryEnabled: false,
  subAgentEnabled: false,
  subAgentIds: [],
  sandboxConfigId: undefined, // 默认「无」
  sensitiveFilterEnabled: false,
  sensitiveWordConfigId: undefined,
  hookIds: [],
  version: '1.0.0',
  maxIterations: 10,
  showToolProcess: true,
  toolChoiceStrategy: AiToolChoiceStrategyEnum.AUTO,
  toolChoiceName: undefined,
  taskEnabled: true,
  askQuestionEnabled: true,
  compactionEnabled: true,
  compactionConfig: undefined,
  agentMode: createAgentMode,
  a2aConfig: createAgentMode === AiAgentModeEnum.A2A ? createA2aConfig() : undefined,
})
const a2a = computed(() => formData.value.agentMode === AiAgentModeEnum.A2A) // 是否为远端 A2A：页面内不可切换
const formSchema = createFormSchema({
  name: [{ required: true, message: 'Agent 名称不能为空' }],
  category: [{ required: true, message: '分类不能为空' }],
  providerId: [{ required: () => !a2a.value, message: '模型供应商不能为空' }],
  modelId: [{ required: () => !a2a.value, message: '对话模型不能为空' }],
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
const formRef = ref<FormInstance>()
const a2aRef = ref<InstanceType<typeof AgentA2aConfig>>()
const draftRef = ref<InstanceType<typeof AgentDraftPopup>>()
const advancedRef = ref<InstanceType<typeof AgentAdvancedPopup>>()
const architectureRef = ref<InstanceType<typeof AgentArchitecturePopup>>()
const agentStatus = ref<number>() // Agent 状态：停用的 Agent 不能发起对话；新增时为空
const chatable = computed(() => agentStatus.value === undefined || agentStatus.value === CommonStatusEnum.ENABLE)

const toolList = ref<AiToolRespVO[]>([])
const workflowList = ref<AiWorkflowRespVO[]>([]) // 当前用户可以正式运行的工作流
const mcpList = ref<AiMcpRespVO[]>([])
const subAgentList = ref<AiAgentRespVO[]>([]) // 当前用户可用的 Agent
const sandboxList = ref<AiSandboxConfigRespVO[]>([]) // 当前用户可用的沙箱配置

const promptLoading = ref(false) // 系统指令生成中
const promptBackup = ref<string>() // 替换前的系统指令；undefined 表示没有可撤销的内容
let unloaded = false // 页面已卸载：丢弃晚到的生成结果

/** 空的 A2A 连接配置 */
function createA2aConfig(): AiAgentA2aConfig {
  return {
    type: AiA2aTypeEnum.WELLKNOWN,
    agentName: undefined,
    baseUrl: undefined,
    relativeCardPath: undefined,
    authHeaders: {},
    nacosProperties: {},
  }
}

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
  if (!props.id && !a2a.value) {
    draftRef.value?.open()
  }
}

/** 草稿生成成功：回填表单，保存前可继续修改 */
function handleDraftSuccess(draft: AiAgentDraftRespVO) {
  formData.value = { ...formData.value, ...draft, presetQuestions: draft.presetQuestions ?? [] }
  toast.success('草稿已填入，请检查后点击「保存」')
}

/** 加载可挂载的资源选项：互不影响，加载失败的类别为空 */
async function loadOptions() {
  await Promise.allSettled([
    getSimpleToolList().then((list) => {
      toolList.value = list
    }),
    getSimpleWorkflowList().then((list) => {
      workflowList.value = list
    }),
    getSimpleMcpList().then((list) => {
      mcpList.value = list
    }),
    getSimpleAgentList().then((list) => {
      subAgentList.value = list
    }),
    getUsableSandboxConfigSimpleList().then((list) => {
      sandboxList.value = list
    }),
  ])
}

/** 加载 Agent 详情：读不到或不是本人创建时返回，避免停留在空表单里被当成新增保存 */
async function getDetail() {
  const id = parseId(props.id)
  if (props.id != null && !id) {
    return handleBack()
  }
  if (!id) {
    return
  }
  formLoading.value = true
  try {
    const data = await getAgentMy(id)
    if (!data) {
      toast.warning('Agent 不存在或无权查看')
      return delay(handleBack)
    }
    // 详情接口也返回市场中他人的 Agent（不含系统指令、A2A 配置），但只有创建者能保存
    if (data.userId !== userStore.userInfo.userId) {
      toast.warning('只能编辑自己创建的 Agent')
      return delay(handleBack)
    }
    const agentMode = data.agentMode ?? AiAgentModeEnum.LOCAL
    formData.value = {
      ...data,
      presetQuestions: data.presetQuestions ?? [],
      agentMode,
      a2aConfig: agentMode === AiAgentModeEnum.A2A ? (data.a2aConfig ?? createA2aConfig()) : data.a2aConfig,
    }
    agentStatus.value = data.status
  } catch {
    // 加载失败已由请求层提示；返回列表，避免停留在空表单里被当成新增保存
    delay(handleBack)
  } finally {
    formLoading.value = false
  }
}

/** 只提交当前连接方式用到的字段；另一种方式填过的内容留在表单里，切回时恢复 */
function buildA2aConfig(config: AiAgentA2aConfig): AiAgentA2aConfig {
  if (config.type === AiA2aTypeEnum.NACOS) {
    return {
      type: config.type,
      agentName: config.agentName,
      nacosProperties: config.nacosProperties,
    }
  }
  return { ...config, nacosProperties: undefined }
}

/** 提交表单；chat 为 true 时保存后去对话 */
async function handleSubmit(chat: boolean) {
  // 编辑时详情未加载成功，不提交
  if (props.id && !formData.value.id) {
    return
  }
  // 校验表单
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  if (a2a.value) {
    const error = a2aRef.value?.validate()
    if (error) {
      toast.warning(error)
      return
    }
  }
  formLoading.value = true
  try {
    const data = { ...formData.value } as AiAgentSaveReqVO
    data.sandboxConfigId = data.sandboxConfigId || undefined // 清空时按「无」提交
    data.sensitiveWordConfigId = data.sensitiveWordConfigId || undefined // 清空时按未选择提交
    data.a2aConfig = a2a.value ? buildA2aConfig(data.a2aConfig!) : undefined // 本地 ReAct 不提交连接配置
    // 提交请求
    let id = data.id
    if (formData.value.id) {
      await updateAgentMy(data)
      toast.success('修改成功')
    } else {
      id = await createAgentMy(data)
      toast.success('新增成功')
    }
    promptBackup.value = undefined
    uni.$emit('ai:agent:reload')
    // 去对话；或者新增后换到这个 Agent 的编排页，继续编辑时走修改
    if (chat) {
      delay(() => uni.redirectTo({ url: `/pages-ai/session/index?agentId=${id}` }))
    } else if (!props.id) {
      delay(() => uni.redirectTo({ url: `/pages-ai/agent/form/index?id=${id}` }))
    }
  } finally {
    formLoading.value = false
  }
}

/** 打开高级设置 */
function openAdvanced() {
  if (a2a.value) {
    return
  }
  advancedRef.value?.open(formData.value)
}

/** 高级设置确定：写回表单，保存时一并提交 */
function handleAdvancedConfirm(data: Partial<AiAgentSaveReqVO>) {
  Object.assign(formData.value, data)
}

/** 打开能力预览 */
function openArchitecture() {
  architectureRef.value?.open(formData.value)
}

/** 系统指令的 AI 生成、AI 优化：复用草稿接口，只取其中的系统指令；替换前留一份备份用于撤销 */
async function generatePrompt(optimize: boolean) {
  // 按原样提交：描述为空白时改用名称
  const description = [formData.value.description, formData.value.name].find(item => item?.trim())
  if (!description) {
    toast.warning('请先填写 Agent 的名称或描述')
    return
  }
  const current = formData.value.systemPrompt ?? ''
  if (optimize) {
    if (!current.trim()) {
      toast.warning('请先填写系统指令，或使用「AI 生成」')
      return
    }
    if (current.length > 4000) {
      toast.warning('系统指令超过 4000 字，不能使用 AI 优化')
      return
    }
  } else if (current.trim()) {
    try {
      await dialog.confirm({
        title: '提示',
        msg: '生成的内容会替换现有的系统指令，替换后可以点击「撤销」恢复。是否继续？',
      })
    } catch {
      return
    }
  }
  // 提交请求
  promptLoading.value = true
  try {
    const draft = await generateAgentDraft({
      description,
      modelId: formData.value.modelId,
      systemPrompt: optimize ? current : undefined,
    })
    // 期间已离开页面：丢弃结果
    if (unloaded || !draft?.systemPrompt) {
      return
    }
    promptBackup.value = formData.value.systemPrompt ?? ''
    formData.value.systemPrompt = draft.systemPrompt
    toast.success(optimize ? '系统指令已优化' : '系统指令已生成')
  } finally {
    promptLoading.value = false
  }
}

/** 撤销最近一次 AI 生成、AI 优化 */
function undoPrompt() {
  formData.value.systemPrompt = promptBackup.value
  promptBackup.value = undefined
}

/** 初始化 */
onMounted(() => {
  loadOptions()
  getDetail()
  if (!props.id && props.draft === '1') {
    openDraft()
  }
})

/** 卸载 */
onUnload(() => {
  unloaded = true
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar :title="title" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text v-if="!props.id && !a2a" class="text-28rpx text-[#333]" @click="openDraft">智能创建</text>
        </view>
      </template>
    </wd-navbar>

    <!-- 概要 -->
    <view class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
      <view class="flex items-center gap-20rpx">
        <view class="h-80rpx w-80rpx flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-[#e8f3ff]">
          <wd-img v-if="formData.avatar" :src="formData.avatar" width="80rpx" height="80rpx" mode="aspectFill" />
          <wd-icon v-else name="robot" size="40rpx" color="#1677ff" />
        </view>
        <view class="min-w-0 flex-1">
          <view class="truncate text-32rpx text-[#333] font-semibold">
            {{ formData.name || '新建 Agent' }}
          </view>
          <view class="mt-8rpx flex items-center gap-12rpx">
            <wd-tag type="primary" variant="light" round>
              v{{ formData.version || '1.0.0' }}
            </wd-tag>
            <dict-tag :type="DICT_TYPE.AI_AGENT_MODE" :value="formData.agentMode" />
          </view>
        </view>
      </view>
      <view v-if="!a2a" class="mt-20rpx flex gap-16rpx">
        <wd-button class="flex-1" size="small" variant="plain" icon="settings" @click="openAdvanced">
          高级设置
        </wd-button>
        <wd-button class="flex-1" size="small" variant="plain" icon="eye" @click="openArchitecture">
          能力预览
        </wd-button>
      </view>
    </view>

    <!-- 表单区域 -->
    <wd-form ref="formRef" :model="formData" :schema="formSchema">
      <!-- 基础信息 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
        基础信息
      </view>
      <wd-cell-group border>
        <wd-form-item title="名称" title-width="200rpx" prop="name">
          <wd-input v-model="formData.name" :maxlength="64" clearable placeholder="请输入 Agent 名称" />
        </wd-form-item>
        <wd-form-item title="版本号" title-width="200rpx" prop="version">
          <wd-input v-model="formData.version" :maxlength="32" clearable placeholder="1.0.0" />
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
        <wd-form-item title="头像" title-width="200rpx" prop="avatar">
          <yd-upload-img v-model="formData.avatar" />
        </wd-form-item>
        <wd-form-item title="描述" title-width="200rpx" prop="description">
          <wd-textarea v-model="formData.description" :maxlength="500" show-word-limit clearable placeholder="请输入 Agent 描述" />
        </wd-form-item>
      </wd-cell-group>

      <!-- 远端 A2A 提示 -->
      <view v-if="a2a" class="mx-24rpx mt-24rpx rounded-8rpx bg-[#fffbe6] px-20rpx py-16rpx text-24rpx text-[#d48806] leading-36rpx">
        远端 A2A 智能体由对方运行：本地的模型、系统指令、能力配置与高级设置不生效，欢迎语、预设问题仍然在对话页展示。
      </view>

      <!-- 模型 -->
      <template v-if="!a2a">
        <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
          模型
        </view>
        <wd-cell-group border>
          <ModelProviderFormPicker
            v-model="formData.providerId"
            label="供应商"
            label-width="200rpx"
            prop="providerId"
            placeholder="请选择模型供应商"
            @change="handleProviderChange"
          />
          <ModelFormPicker
            v-model="formData.modelId"
            :model-type="AiModelTypeEnum.CHAT"
            :provider-id="formData.providerId"
            label="对话模型"
            label-width="200rpx"
            prop="modelId"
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
      </template>

      <!-- 对话设定 -->
      <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
        对话设定
      </view>
      <wd-cell-group border>
        <wd-form-item v-if="!a2a" title="系统指令" title-width="200rpx" prop="systemPrompt">
          <view class="w-full">
            <view class="mb-8rpx flex items-center justify-end gap-24rpx text-24rpx">
              <text :class="promptLoading ? 'text-[#bbb]' : 'text-[#1677ff]'" @click="!promptLoading && generatePrompt(false)">
                {{ promptLoading ? '生成中...' : 'AI 生成' }}
              </text>
              <text :class="promptLoading ? 'text-[#bbb]' : 'text-[#1677ff]'" @click="!promptLoading && generatePrompt(true)">
                AI 优化
              </text>
              <text v-if="promptBackup !== undefined" :class="promptLoading ? 'text-[#bbb]' : 'text-[#666]'" @click="!promptLoading && undoPrompt()">
                撤销
              </text>
            </view>
            <wd-textarea
              v-model="formData.systemPrompt"
              :maxlength="10000"
              show-word-limit
              auto-height
              clearable
              :disabled="promptLoading"
              placeholder="请输入 Agent 系统指令；也可以先填写名称、描述，再点击「AI 生成」"
            />
          </view>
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

      <!-- A2A 连接配置 -->
      <template v-if="a2a && formData.a2aConfig">
        <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
          A2A 连接配置
        </view>
        <AgentA2aConfig ref="a2aRef" v-model="formData.a2aConfig" />
      </template>

      <!-- 能力配置 -->
      <template v-else>
        <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
          能力配置
        </view>
        <AgentResourceCard v-model:enabled="formData.toolEnabled" title="工具" icon="tool" description="模型可以调用的自定义工具" :count="formData.toolIds?.length">
          <yd-form-picker
            v-model="formData.toolIds"
            label="关联工具"
            type="checkbox"
            filterable
            :columns="toolList"
            label-key="name"
            value-key="id"
            :disabled="!formData.toolEnabled"
            placeholder="请选择工具"
          />
        </AgentResourceCard>
        <AgentResourceCard v-model:enabled="formData.workflowEnabled" title="工作流" icon="branch" description="已发布工作流挂载为可调用工具" :count="formData.workflowIds?.length">
          <yd-form-picker
            v-model="formData.workflowIds"
            label="关联工作流"
            type="checkbox"
            filterable
            :columns="workflowList"
            label-key="name"
            value-key="id"
            :disabled="!formData.workflowEnabled"
            placeholder="请选择已发布的工作流"
          />
        </AgentResourceCard>
        <AgentResourceCard v-model:enabled="formData.mcpEnabled" title="MCP" icon="link" description="接入 MCP 服务提供的工具" :count="formData.mcpIds?.length">
          <yd-form-picker
            v-model="formData.mcpIds"
            label="关联 MCP"
            type="checkbox"
            filterable
            :columns="mcpList"
            label-key="name"
            value-key="id"
            :disabled="!formData.mcpEnabled"
            placeholder="请选择 MCP"
          />
        </AgentResourceCard>
        <AgentResourceCard v-model:enabled="formData.knowledgeEnabled" title="知识库" icon="book" description="回答前检索知识库里的内容" :count="formData.knowledgeBaseIds?.length">
          <KnowledgeFormPicker
            v-model="formData.knowledgeBaseIds"
            label="关联知识库"
            label-width="200rpx"
            type="checkbox"
            filterable
            :disabled="!formData.knowledgeEnabled"
            placeholder="请选择知识库"
          />
        </AgentResourceCard>
        <AgentResourceCard v-model:enabled="formData.skillEnabled" title="Skill" icon="bulb" description="按需加载的技能说明与脚本" :count="formData.skillIds?.length">
          <SkillFormPicker
            v-model="formData.skillIds"
            label="关联 Skill"
            label-width="200rpx"
            type="checkbox"
            filterable
            :disabled="!formData.skillEnabled"
            placeholder="请选择 Skill"
          />
        </AgentResourceCard>
        <AgentResourceCard v-model:enabled="formData.subAgentEnabled" title="子 Agent" icon="user-group" description="可以委派任务的其他 Agent" :count="formData.subAgentIds?.length">
          <yd-form-picker
            v-model="formData.subAgentIds"
            label="关联子 Agent"
            type="checkbox"
            filterable
            :columns="subAgentList"
            label-key="name"
            value-key="id"
            :disabled="!formData.subAgentEnabled"
            placeholder="请选择可委派任务的 Agent"
          />
        </AgentResourceCard>

        <!-- 其他能力 -->
        <view class="px-24rpx pb-12rpx pt-8rpx text-28rpx text-[#333] font-semibold">
          其他能力
        </view>
        <AgentResourceCard v-model:enabled="formData.webSearchEnabled" title="联网搜索" icon="search-line" description="需要时联网搜索最新的信息" />
        <AgentResourceCard v-model:enabled="formData.memoryEnabled" title="长期记忆" icon="storage" description="跨会话记住用户的偏好与事实" />
        <AgentResourceCard title="代码沙箱" icon="code-square" description="在隔离环境里执行命令、读写文件" :switchable="false">
          <yd-form-picker
            v-model="formData.sandboxConfigId"
            label="沙箱配置"
            :columns="sandboxList"
            label-key="name"
            value-key="id"
            clearable
            placeholder="无（不使用沙箱）"
          />
        </AgentResourceCard>
      </template>
    </wd-form>
    <view class="h-180rpx" />

    <!-- 底部操作 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button class="flex-1" type="primary" variant="plain" :loading="formLoading" @click="handleSubmit(false)">
          保存
        </wd-button>
        <wd-button class="flex-1" type="primary" :disabled="formLoading || !chatable" @click="handleSubmit(true)">
          保存并去对话
        </wd-button>
      </view>
    </view>

    <!-- 智能创建弹窗 -->
    <AgentDraftPopup ref="draftRef" @success="handleDraftSuccess" />
    <!-- 高级设置弹层 -->
    <AgentAdvancedPopup ref="advancedRef" @confirm="handleAdvancedConfirm" />
    <!-- 能力预览弹层 -->
    <AgentArchitecturePopup ref="architectureRef" />
  </view>
</template>
