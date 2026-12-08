<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-12rpx">
          <view class="h-56rpx w-56rpx flex items-center justify-center" @click.stop="handleBack">
            <wd-icon name="left" size="40rpx" color="#333" />
          </view>
          <view class="h-56rpx w-56rpx flex items-center justify-center" @click.stop="sessionListVisible = true">
            <wd-icon name="menu-unfold" size="38rpx" color="#333" />
          </view>
        </view>
      </template>
      <template #title>
        <!-- 新会话：直接选 Agent；发出首条消息、会话入库后不再提供切换入口 -->
        <view
          v-if="!activeSessionId && agentList.length > 0"
          class="max-w-360rpx flex items-center justify-center gap-8rpx"
          @click="openAgentPicker"
        >
          <AgentAvatar :avatar="activeAgent?.avatar" size="40rpx" />
          <text class="truncate text-30rpx text-[#333] font-semibold">{{ activeAgent?.name || '选择 Agent' }}</text>
          <wd-icon name="arrow-down" size="24rpx" color="#999" />
        </view>
        <!-- 历史会话：会话标题、原绑定的 Agent 名称 -->
        <view v-else class="max-w-360rpx flex flex-col items-center leading-tight">
          <text class="max-w-full truncate text-30rpx text-[#333] font-semibold">{{ activeSession?.title || 'Agent 会话' }}</text>
          <text v-if="activeSession && (activeSession.agentName || activeAgent)" class="max-w-full truncate text-22rpx text-[#999]">
            {{ activeSession.agentName || activeAgent?.name }}
          </text>
        </view>
      </template>
      <template #right>
        <view class="h-56rpx w-56rpx flex items-center justify-center" @click.stop="menuVisible = true">
          <wd-icon name="more" size="38rpx" color="#333" />
        </view>
      </template>
    </wd-navbar>

    <!-- 消息列表：聊天记录模式，数据最新在前 -->
    <z-paging
      ref="pagingRef"
      v-model="messageList"
      use-chat-record-mode
      :fixed="false"
      class="min-h-0 flex-1"
      :auto="false"
      bg-color="#f7f8fa"
      bottom-bg-color="#f7f8fa"
      @query="queryList"
      @cell-style-change="cellStyle = $event"
    >
      <view class="px-28rpx pt-24rpx">
        <view v-for="item in messageList" :key="item.id" :style="cellStyle">
          <MessageItem
            :item="item"
            :source-ready="isSourceReady(item)"
            :can-regenerate="canRegenerate(item)"
            :can-edit="canEdit(item)"
            @copy="handleCopy"
            @regenerate="handleRegenerate"
            @edit-resend="handleEditResend"
            @toggle-source="handleSourceToggle"
          />
        </view>
      </view>

      <!-- 空状态：没有可用的 Agent，或新会话的欢迎区 -->
      <template #empty>
        <view v-if="!agentLoading && agentList.length === 0" class="px-48rpx py-120rpx text-center text-26rpx text-[#999] leading-42rpx">
          暂无可用的 Agent，请先在「Agent 配置」中创建，或到市场挑选
        </view>
        <view v-else-if="activeAgent && !activeSessionId" class="flex flex-col items-center px-40rpx py-80rpx text-center">
          <AgentAvatar :avatar="activeAgent.avatar" size="112rpx" />
          <view class="mt-24rpx max-w-full truncate text-40rpx text-[#333] font-semibold">
            {{ activeAgent.name }}
          </view>
          <view class="mt-16rpx whitespace-pre-wrap text-27rpx text-[#999] leading-44rpx">
            {{ activeAgent.welcomeMessage || DEFAULT_WELCOME_MESSAGE }}
          </view>
          <!-- 预设问题：有才展示 -->
          <view v-if="activeAgent.presetQuestions?.length" class="mt-40rpx w-full flex flex-col gap-18rpx">
            <view
              v-for="question in activeAgent.presetQuestions"
              :key="question"
              class="rounded-28rpx bg-white px-28rpx py-22rpx text-left text-27rpx text-[#333] shadow-[0_8rpx_32rpx_rgba(0,0,0,0.04)]"
              @click="sendPresetQuestion(question)"
            >
              {{ question }}
            </view>
          </view>
        </view>
        <view v-else class="py-120rpx text-center text-26rpx text-[#999]">
          暂无消息
        </view>
      </template>

      <!-- 输入区 -->
      <template #bottom>
        <MessageInput
          v-model="prompt"
          v-model:attachment-urls="attachmentUrls"
          v-model:web-search="webSearch"
          v-model:reasoning-level="reasoningLevel"
          :disabled="!activeAgent"
          :streaming="streaming"
          :stop-requested="stopRequested"
          :web-search-enabled="activeAgent?.webSearchEnabled"
          :reasoning-levels="reasoningLevels"
          :model-id="currentModelId"
          :model-list="chatModelList"
          @update:model-id="handleModelChange"
          @send="sendMessage()"
          @stop="handleStop"
        />
      </template>
    </z-paging>

    <!-- 会话列表 -->
    <SessionListPopup
      v-model="sessionListVisible"
      :session-list="sessionList"
      :loading="sessionLoading"
      :active-id="activeSessionId"
      @create="handleNewSession"
      @select="handleSessionSelect"
      @more="handleSessionMore"
    />

    <!-- 选择 Agent -->
    <AgentPickerPopup
      v-model="agentPickerVisible"
      :agent-list="agentList"
      :active-id="activeAgentId"
      @select="handleAgentChange"
    />

    <!-- 消息来源 -->
    <MessageSourcesPopup v-model:type="sourceType" :message="sourceMessage" @close="closeSource" />

    <!-- 我的记忆 -->
    <MemoryPopup ref="memoryRef" :agent-id="activeAgentId" />

    <!-- 右上角菜单：新会话、我的记忆、置顶、删除 -->
    <wd-action-sheet v-model="menuVisible" :actions="menuActions" @select="handleMenuSelect" />
    <!-- 会话列表项操作 -->
    <wd-action-sheet v-model="sessionActionVisible" :actions="sessionActions" @select="handleSessionAction" />
  </view>
</template>

<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai1/agent'
import type { AiModelRespVO } from '@/api/ai1/model/model'
import type { AiSessionRespVO } from '@/api/ai1/session'
import type { SessionStreamHandlers } from '@/api/ai1/session/message'
import type { AiSessionMessageItem, SessionSourceType } from '@/pages-ai1/utils/session'
import { onShow, onUnload } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, nextTick, onMounted, reactive, ref, watch } from 'vue'
import { getSimpleAgentList } from '@/api/ai1/agent'
import { getSimpleModelList } from '@/api/ai1/model/model'
import {
  createSessionMy,
  deleteSessionMy,
  getSessionMyList,
  updateSessionModelMy,
  updateSessionMy,
} from '@/api/ai1/session'
import {
  getSessionMessageMyList,
  resumeSessionMessageStream,
  sendSessionMessageStream,
  stopSessionMessageMy,
} from '@/api/ai1/session/message'
import { createSseController } from '@/http/sse'
import { getReasoningLevels, resolveReasoningLevel } from '@/pages-ai1/utils/reasoning'
import { getSessionMessageText } from '@/pages-ai1/utils/session'
import { navigateBackPlus } from '@/utils'
import {
  AiModelTypeEnum,
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  AiSessionSourceTypeEnum,
  AiSessionStreamEventEnum,
} from '@/utils/constants'
import { getFileNameFromUrl } from '@/utils/download'
import { parseId } from '@/utils/id'
import AgentAvatar from './components/agent-avatar.vue'
import AgentPickerPopup from './modules/agent-picker-popup.vue'
import MemoryPopup from './components/memory-popup.vue'
import MessageInput from './modules/message-input.vue'
import MessageItem from './modules/message-item.vue'
import MessageSourcesPopup from './modules/message-sources-popup.vue'
import SessionListPopup from './modules/session-list-popup.vue'

const props = defineProps<{
  agentId?: string // 以指定 Agent 开始新会话
  id?: string // 打开指定会话
  intent?: string // 页面打开意图，sessions 表示初始化后打开会话列表抽屉
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const AGENT_ID_CACHE_KEY = 'AI_SESSION_AGENT_ID' // 缓存 Key：上次选择的 Agent 编号
const DEFAULT_AGENT_CODE = 'default' // 内置默认 Agent（通用助手）的标识，新会话空白页默认使用
const DEFAULT_WELCOME_MESSAGE = '你好，有什么可以帮你的？' // Agent 未配置欢迎语时的兜底文案
const MAX_RESUME_ATTEMPTS = 3 // 断线后最多自动续传的次数
const RESUME_DELAY_MS = 500 // 续传的等待基数，单位：毫秒
const STOP_CONFIRM_DELAY_MS = 30_000 // 停止后等待终态的时长，超时回读确认，单位：毫秒

const toast = useToast()
const dialog = useDialog()
const activeSessionId = ref<number>() // 当前选中的会话编号，为空表示新会话
const memoryRef = ref<InstanceType<typeof MemoryPopup>>() // 长期记忆弹窗
const draftModelId = ref<number>() // 新会话（尚未创建）选择的模型
const messageList = ref<AiSessionMessageItem[]>([]) // 消息列表，最新在前
const pagingRef = ref<any>() // 分页组件引用
const cellStyle = ref<Record<string, string>>({ transform: 'scaleY(-1)' }) // 聊天记录模式单元格倒置样式
const messageLoading = ref(false) // 消息列表加载中
const sourceTarget = ref<AiSessionMessageItem>() // 来源弹窗查看的消息
const streaming = ref(false) // 是否正在接收流
const stopRequested = ref(false) // 是否已点击停止，等待服务端终态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

// ==================== Agent ====================

const agentList = ref<AiAgentRespVO[]>([]) // Agent 列表
const agentLoading = ref(false) // Agent 列表加载中
const activeAgentId = ref<number>() // 当前选中的 Agent 编号
const activeAgent = computed(() => agentList.value.find(item => item.id === activeAgentId.value)) // 当前 Agent
const agentPickerVisible = ref(false) // Agent 选择弹窗显示状态

/** 加载 Agent 精简列表 */
async function getAgentList() {
  agentLoading.value = true
  try {
    agentList.value = await getSimpleAgentList()
  } finally {
    agentLoading.value = false
  }
}

/** 新会话空白页选中 Agent：保留输入框内容，发出第一条消息后会话绑定该 Agent */
function selectAgent(agentId: number) {
  resetSession()
  activeAgentId.value = agentId
  uni.setStorageSync(AGENT_ID_CACHE_KEY, agentId)
}

/** 打开 Agent 选择：只在新会话、未在创建会话时可用 */
function openAgentPicker() {
  if (activeSessionId.value || streaming.value) {
    return
  }
  agentPickerVisible.value = true
}

/** 切换 Agent：只在新会话、未在创建会话时生效，避免会话绑错 Agent */
function handleAgentChange(agentId: number) {
  if (activeSessionId.value || streaming.value) {
    return
  }
  selectAgent(agentId)
}

/** 获得初始 Agent：优先页面参数，其次内置通用助手，再次缓存，最后第一个 */
function resolveInitialAgentId(): number | undefined {
  const exists = (id?: number) => !!id && agentList.value.some(item => item.id === id)
  const queryAgentId = parseId(props.agentId)
  if (exists(queryAgentId)) {
    return queryAgentId
  }
  if (props.agentId) {
    toast.warning('指定的 Agent 不存在、已关闭或已被删除')
  }
  const defaultAgent = agentList.value.find(item => item.code === DEFAULT_AGENT_CODE)
  if (defaultAgent) {
    return defaultAgent.id
  }
  const cacheAgentId = parseId(uni.getStorageSync(AGENT_ID_CACHE_KEY))
  if (exists(cacheAgentId)) {
    return cacheAgentId
  }
  return agentList.value[0]?.id
}

// ==================== 会话 ====================

const sessionList = ref<AiSessionRespVO[]>([]) // 会话列表
const sessionLoading = ref(false) // 会话列表加载中
const sessionListVisible = ref(false) // 会话列表弹窗显示状态
const activeSession = computed(() => sessionList.value.find(item => item.id === activeSessionId.value)) // 当前会话
const menuVisible = ref(false) // 右上角菜单显示状态
const sessionActionVisible = ref(false) // 会话列表项操作显示状态
const actionSession = ref<AiSessionRespVO>() // 当前操作的会话
const menuActions = computed(() => { // 右上角菜单
  const actions: { name: string, value: string }[] = [{ name: '新会话', value: 'new' }]
  if (activeAgent.value?.memoryEnabled) {
    actions.push({ name: '我的记忆', value: 'memory' })
  }
  if (activeSession.value) {
    actions.push(
      { name: activeSession.value.pinned ? '取消置顶' : '置顶会话', value: 'pin' },
      { name: '删除会话', value: 'delete' },
    )
  }
  return actions
})
const sessionActions = computed(() => [ // 会话列表项操作
  { name: actionSession.value?.pinned ? '取消置顶' : '置顶', value: 'pin' },
  { name: '重命名', value: 'rename' },
  { name: '删除', value: 'delete', color: '#f5222d' },
])

/** 加载会话列表 */
async function getSessionList() {
  sessionLoading.value = true
  try {
    sessionList.value = await getSessionMyList()
  } finally {
    sessionLoading.value = false
  }
}

/** 回到新会话：断开接收，清空当前会话、新会话选择的模型与消息 */
function resetSession() {
  stopStream()
  activeSessionId.value = undefined
  draftModelId.value = undefined
  sourceTarget.value = undefined
  messageList.value = []
  pagingRef.value?.reload()
}

/** 新会话：首次发送时才创建会话 */
function handleNewSession() {
  sessionListVisible.value = false
  if (!activeSessionId.value) {
    toast.warning('已经是新会话')
    return
  }
  resetSession()
}

/** 会话列表选中会话 */
function handleSessionSelect(session: AiSessionRespVO) {
  sessionListVisible.value = false
  selectSession(session.id)
}

/** 选中会话：直接加载它的 Agent */
function selectSession(sessionId: number) {
  if (sessionId === activeSessionId.value) {
    // 断线后允许重开当前会话；接收或加载中避免重复请求
    if (streaming.value || messageLoading.value || !hasInterruptedMessage()) {
      return
    }
  }
  stopStream()
  const session = sessionList.value.find(item => item.id === sessionId)
  if (session) {
    activeAgentId.value = session.agentId
  }
  if (sessionId !== activeSessionId.value) {
    sourceTarget.value = undefined
  }
  activeSessionId.value = sessionId
  messageList.value = []
  pagingRef.value?.reload()
}

/** 打开会话列表项操作 */
function handleSessionMore(session: AiSessionRespVO) {
  actionSession.value = session
  sessionActionVisible.value = true
}

/** 会话列表项操作 */
function handleSessionAction({ item }: { item: { value: string } }) {
  const session = actionSession.value
  if (!session) {
    return
  }
  if (item.value === 'pin') {
    handleSessionPin(session)
  } else if (item.value === 'rename') {
    handleSessionRename(session)
  } else if (item.value === 'delete') {
    handleSessionDelete(session)
  }
}

/** 修改会话标题 */
async function handleSessionRename(session: AiSessionRespVO) {
  let result: { value?: string | number }
  try {
    result = await dialog.prompt({
      title: '重命名会话',
      inputValue: session.title || '',
      inputProps: { placeholder: '请输入会话标题', maxlength: 50 },
      inputValidate: value => String(value).trim() || '会话标题不能为空',
    })
  } catch {
    return
  }
  const title = String(result.value || '').trim()
  if (!title || title === session.title) {
    return
  }
  await updateSessionMy({ id: session.id, title })
  session.title = title
  toast.success('修改成功')
}

/** 置顶、取消置顶会话 */
async function handleSessionPin(session: AiSessionRespVO) {
  const pinned = !session.pinned
  await updateSessionMy({ id: session.id, pinned })
  toast.success(pinned ? '已置顶' : '已取消置顶')
  await getSessionList()
}

/** 删除会话 */
async function handleSessionDelete(session: AiSessionRespVO) {
  try {
    await dialog.confirm({ title: '提示', msg: `确认删除会话「${session.title}」？` })
  } catch {
    return
  }
  await deleteSessionMy(session.id)
  if (session.id === activeSessionId.value) {
    resetSession()
  }
  toast.success('删除成功')
  await getSessionList()
}

/** 右上角菜单 */
function handleMenuSelect({ item }: { item: { value: string } }) {
  if (item.value === 'new') {
    handleNewSession()
  } else if (item.value === 'memory') {
    memoryRef.value?.open()
  } else if (item.value === 'pin' && activeSession.value) {
    handleSessionPin(activeSession.value)
  } else if (item.value === 'delete' && activeSession.value) {
    handleSessionDelete(activeSession.value)
  }
}

// ==================== 输入区：模型、思考档位、联网、附件 ====================

const prompt = ref('') // 输入框内容
const attachmentUrls = ref<string[]>([]) // 本轮附件
const webSearch = ref(false) // 是否联网搜索
const currentModelId = computed(() => activeSessionId.value ? activeSession.value?.modelId : draftModelId.value) // 当前选中的会话模型
const chatModelList = ref<AiModelRespVO[]>([]) // 对话模型列表，用于读取思考档位
const reasoningLevel = ref<string>() // 本轮思考档位
const effectiveModel = computed(() => { // 生效模型：会话改选的模型优先，否则 Agent 默认模型
  const modelId = currentModelId.value || activeAgent.value?.modelId
  return chatModelList.value.find(item => item.id === modelId)
})
const reasoningLevels = computed(() => getReasoningLevels(effectiveModel.value?.reasoningConfig)) // 生效模型可选的思考档位

/** 生效模型变化时，思考档位恢复为模型默认档位 */
watch(effectiveModel, (model) => {
  reasoningLevel.value = resolveReasoningLevel(model?.reasoningConfig)
}, { immediate: true })

/** 修改会话模型：已有会话立即保存，新会话在创建时一并保存 */
async function handleModelChange(modelId?: number) {
  if (!activeSessionId.value || !activeSession.value) {
    draftModelId.value = modelId
    return
  }
  const session = activeSession.value
  await updateSessionModelMy({ id: session.id, modelId })
  session.modelId = modelId
  toast.success('修改成功')
}

// ==================== 消息 ====================

let pageActive = true // 页面是否未卸载

/** 加载消息列表：接口按编号正序返回，转为最新在前交给聊天记录模式；自动续传生成中的助手消息 */
async function queryList() {
  const sessionId = activeSessionId.value
  if (!sessionId) {
    pagingRef.value?.completeByNoMore([], true)
    return
  }
  messageLoading.value = true
  let list: AiSessionMessageItem[]
  try {
    list = await getSessionMessageMyList(sessionId)
  } catch {
    if (sessionId === activeSessionId.value) {
      messageLoading.value = false
      pagingRef.value?.complete(false)
    }
    return
  }
  // 加载期间切换了会话、离开了页面或已在接收，丢弃结果（切换会话时已发起新的加载）
  if (sessionId !== activeSessionId.value || !pageActive) {
    return
  }
  messageLoading.value = false
  if (streaming.value) {
    pagingRef.value?.completeByNoMore(messageList.value, true)
    return
  }
  await pagingRef.value?.completeByNoMore([...list].reverse(), true)
  await nextTick()
  // 续传生成中的助手消息：取回列表中的响应式对象
  const generatingMessage = messageList.value.find(item => item.role === AiSessionMessageRoleEnum.ASSISTANT
    && item.status === AiSessionMessageStatusEnum.GENERATING)
  if (generatingMessage) {
    // 后台续传，不等待流结束，避免阻塞会话切换和页面初始化
    resumeMessage(generatingMessage).catch(() => {})
  }
}

/** 是否有已中断接收、仍在生成的助手消息 */
function hasInterruptedMessage() {
  return messageList.value.some(item => item.role === AiSessionMessageRoleEnum.ASSISTANT
    && item.status === AiSessionMessageStatusEnum.GENERATING
    && item.interrupted)
}

/** 来源是否可以展示：本轮已结束且终态已确认；正在接收的最新一条要等接收和回读结束 */
function isSourceReady(item: AiSessionMessageItem) {
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false
  }
  return !(streaming.value && messageList.value[0]?.id === item.id)
}

/** 最新一条已结束（非生成中）的助手消息可重新生成 */
function canRegenerate(item: AiSessionMessageItem) {
  if (streaming.value || item.role !== AiSessionMessageRoleEnum.ASSISTANT || item.id < 0) {
    return false
  }
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false
  }
  return messageList.value[0]?.id === item.id
}

/** 最新一条用户消息可编辑后重发 */
function canEdit(item: AiSessionMessageItem) {
  if (streaming.value || item.role !== AiSessionMessageRoleEnum.USER) {
    return false
  }
  return messageList.value.find(message => message.role === AiSessionMessageRoleEnum.USER)?.id === item.id
}

/** 复制正文：不含思考、工具 */
function handleCopy(item: AiSessionMessageItem) {
  uni.setClipboardData({
    data: getSessionMessageText(item),
    success: () => toast.success('已复制'),
  })
}

// ==================== 来源 ====================

const sourceType = ref<SessionSourceType>(AiSessionSourceTypeEnum.WEB) // 来源弹窗查看的来源类型
const sourceMessage = computed(() => messageList.value.find(item => item.id === sourceTarget.value?.id)) // 实际展示的消息：消息不在当前列表时不展示

/** 打开来源弹窗 */
function handleSourceToggle(item: AiSessionMessageItem, type: SessionSourceType) {
  sourceTarget.value = item
  sourceType.value = type
}

/** 关闭来源弹窗 */
function closeSource() {
  sourceTarget.value = undefined
}

// ==================== 发送与流式接收 ====================

let stopSubmitted = false // 停止请求是否已提交
let stopTimer: ReturnType<typeof setTimeout> | undefined // 停止等待的定时器
let streamController: AbortController | undefined // SSE 中止控制器
let streamingMessage: AiSessionMessageItem | undefined // 当前接收的助手消息
let streamSeq = 0 // 流序号，用于丢弃过期流的事件

/** 发送预设问题 */
function sendPresetQuestion(question: string) {
  prompt.value = question
  sendMessage()
}

/** 取用户消息附件的地址（后端返回的是临时地址，发送时由后端校验并规范化）；没有可用地址的附件不重发 */
function getAttachmentUrls(userMessage: AiSessionMessageItem): string[] | undefined {
  const urls = (userMessage.attachments || []).map(item => item.url).filter((url): url is string => !!url)
  return urls.length > 0 ? urls : undefined
}

/** 重新生成：用上一条用户消息的内容追加新一轮 */
function handleRegenerate(assistantMessage: AiSessionMessageItem) {
  const index = messageList.value.findIndex(item => item.id === assistantMessage.id)
  const userMessage = messageList.value.slice(index + 1).find(item => item.role === AiSessionMessageRoleEnum.USER)
  if (!userMessage) {
    return
  }
  sendMessage({
    content: getSessionMessageText(userMessage),
    attachments: getAttachmentUrls(userMessage),
  })
}

/** 编辑后重发：内容与附件回填输入框，修改后发送，追加新一轮 */
function handleEditResend(userMessage: AiSessionMessageItem) {
  prompt.value = getSessionMessageText(userMessage)
  attachmentUrls.value = getAttachmentUrls(userMessage) || []
}

/** 发送消息：输入区提交、预设问题、重新生成的统一入口；override 用于重新生成，使用指定的内容与附件 */
async function sendMessage(override?: { content: string, attachments?: string[] }) {
  // 1. 校验
  const content = (override ? override.content : prompt.value).trim()
  if (!content) {
    toast.warning('请输入你的问题')
    return
  }
  if (streaming.value || !activeAgentId.value) {
    return
  }
  // 首屏消息加载中不发送，避免新消息被加载结果覆盖
  if (messageLoading.value) {
    toast.warning('消息加载中，请稍候再发送')
    return
  }

  // 2. 新会话时，先创建会话
  if (!activeSessionId.value) {
    const seq = streamSeq // 切换 Agent、会话时序号会变化
    streaming.value = true // 防止重复发送
    try {
      const sessionId = await createSessionMy({ agentId: activeAgentId.value })
      // 创建期间切换了 Agent 或会话，不再发送
      if (seq !== streamSeq) {
        return
      }
      activeSessionId.value = sessionId
      await getSessionList()
      // 新会话选择了模型时，保存到会话
      if (seq === streamSeq && draftModelId.value && activeSession.value) {
        const session = activeSession.value
        await updateSessionModelMy({ id: session.id, modelId: draftModelId.value })
        session.modelId = draftModelId.value
      }
    } catch {
      return
    } finally {
      // 已切换时，接收状态归新的 Agent、会话所有，不再复位
      if (seq === streamSeq) {
        streaming.value = false
      }
    }
    if (seq !== streamSeq) {
      return
    }
  }
  const sessionId = activeSessionId.value!

  // 3. 追加用户消息、助手消息；编号为临时值，由 stream 事件回填
  let attachments: string[] | undefined
  if (override) {
    attachments = override.attachments?.length ? [...override.attachments] : undefined
  } else {
    prompt.value = ''
    attachments = attachmentUrls.value.length > 0 ? [...attachmentUrls.value] : undefined
    attachmentUrls.value = []
  }
  const now = Date.now()
  const userMessage = reactive<AiSessionMessageItem>({
    id: -now,
    sessionId,
    role: AiSessionMessageRoleEnum.USER,
    parts: [{ id: 'p1', type: AiSessionMessagePartTypeEnum.TEXT, text: content }],
    status: AiSessionMessageStatusEnum.SUCCESS,
    attachments: attachments?.map(url => ({ name: getFileNameFromUrl(url), url })),
    createTime: new Date(now).toISOString(),
  })
  const assistantMessage = reactive<AiSessionMessageItem>({
    id: -now - 1,
    sessionId,
    role: AiSessionMessageRoleEnum.ASSISTANT,
    parts: [],
    status: AiSessionMessageStatusEnum.GENERATING,
    createTime: new Date(now).toISOString(),
  })
  // 按时间正序传入，z-paging 会插入到列表最前（底部）并滚动到底部
  pagingRef.value?.addChatRecordData([userMessage, assistantMessage])

  // 4. 流式接收
  await runStream(assistantMessage, (controller, handlers) => sendSessionMessageStream({
    sessionId,
    content,
    webSearch: webSearch.value && !!activeAgent.value?.webSearchEnabled,
    attachmentUrls: attachments,
    reasoningLevel: resolveReasoningLevel(effectiveModel.value?.reasoningConfig, reasoningLevel.value),
  }, controller, handlers))
}

/** 续传助手消息 */
async function resumeMessage(assistantMessage: AiSessionMessageItem) {
  assistantMessage.parts = []
  assistantMessage.chunks = undefined
  assistantMessage.webSearchPages = undefined
  assistantMessage.interrupted = false
  await runStream(assistantMessage, (controller, handlers) =>
    resumeSessionMessageStream(assistantMessage.id, undefined, controller, handlers))
}

/** 执行流式接收，意外断线时自动续传 */
async function runStream(
  assistantMessage: AiSessionMessageItem,
  open: (controller: AbortController, handlers: SessionStreamHandlers) => Promise<void>,
) {
  const seq = ++streamSeq
  resetStop()
  streaming.value = true
  streamingMessage = assistantMessage
  // 流状态
  const state = {
    messageId: assistantMessage.id > 0 ? assistantMessage.id : undefined,
    lastEventId: undefined as string | undefined,
    finished: false,
  }
  const handlers = createStreamHandlers(assistantMessage, state, seq)
  let opener = open
  let attempts = 0
  let confirmed = false // 数据库是否已确认终态
  try {
    while (true) {
      const controller = createSseController()
      streamController = controller
      try {
        // 异常交给下方续传判断
        await opener(controller, handlers)
      } catch {}
      // 已切换会话或离开页面
      if (seq !== streamSeq) {
        break
      }
      // 已收到终态，或已请求停止：不再续传
      if (state.finished || stopRequested.value) {
        break
      }
      // 无法续传，或已达上限
      if (!state.messageId || attempts >= MAX_RESUME_ATTEMPTS) {
        assistantMessage.interrupted = true
        toast.warning('连接已中断，可稍后重新打开该会话继续查看')
        break
      }
      attempts++
      await new Promise(resolve => setTimeout(resolve, RESUME_DELAY_MS * attempts))
      // 等待期间被停止
      if (seq !== streamSeq) {
        break
      }
      const messageId = state.messageId
      opener = (controller, handlers) => resumeSessionMessageStream(messageId, state.lastEventId, controller, handlers)
    }
    // 回读数据库终态，避免把连接关闭当作停止或完成
    if (seq === streamSeq && (state.finished || stopRequested.value)) {
      confirmed = await reconcileMessage(assistantMessage, seq)
      if (!confirmed && seq === streamSeq && assistantMessage.status === AiSessionMessageStatusEnum.GENERATING) {
        assistantMessage.interrupted = true
        toast.warning(stopRequested.value
          ? '连接已中断，停止结果尚未确认，请稍后重新打开该会话查看'
          : '连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看')
      }
    }
  } finally {
    // 仍是当前流时才复位
    if (seq === streamSeq) {
      resetStop()
      streaming.value = false
      streamController = undefined
      streamingMessage = undefined
    }
  }
  if ((state.finished || confirmed) && seq === streamSeq) {
    await getSessionList()
  }
}

/** 创建 SSE 回调 */
function createStreamHandlers(
  assistantMessage: AiSessionMessageItem,
  state: { messageId?: number, lastEventId?: string, finished: boolean },
  seq: number,
): SessionStreamHandlers {
  return {
    onEvent: (event) => {
      if (seq !== streamSeq) {
        return
      }
      // 记录事件编号，用于续传
      if (event.id) {
        state.lastEventId = event.id
      }
      switch (event.event) {
        // 助手消息编号
        case AiSessionStreamEventEnum.STREAM:
          state.messageId = parseId(event.data) as number
          assistantMessage.id = state.messageId
          // 消息落库前点击了停止，此时再提交
          if (stopRequested.value) {
            submitStop(seq)
          }
          break
        // 片段文本增量：按 partId 追加，没有就新建
        case AiSessionStreamEventEnum.DELTA: {
          const { partId, partType, text } = event.data || {}
          if (!partId) {
            break
          }
          const part = assistantMessage.parts.find(item => item.id === partId)
          if (part) {
            part.text = (part.text || '') + (text || '')
          } else {
            assistantMessage.parts.push({ id: partId, type: partType, text: text || '' })
          }
          break
        }
        // 完整片段（工具调用）：按编号替换，没有就追加
        case AiSessionStreamEventEnum.PART: {
          const part = event.data
          if (!part?.id) {
            break
          }
          const index = assistantMessage.parts.findIndex(item => item.id === part.id)
          if (index >= 0) {
            assistantMessage.parts[index] = part
          } else {
            assistantMessage.parts.push(part)
          }
          break
        }
        // 引用：整体替换
        case AiSessionStreamEventEnum.REFS:
          assistantMessage.chunks = event.data?.chunks
          assistantMessage.webSearchPages = event.data?.webSearchPages
          break
        // Token 用量
        case AiSessionStreamEventEnum.USAGE:
          Object.assign(assistantMessage, event.data)
          break
        // 终态：生成结束
        case AiSessionStreamEventEnum.DONE:
          state.finished = true
          clearStopTimer()
          // 已请求停止时，终态以数据库为准
          if (!stopRequested.value && assistantMessage.status === AiSessionMessageStatusEnum.GENERATING) {
            assistantMessage.status = event.data?.status ?? AiSessionMessageStatusEnum.SUCCESS
          }
          break
        // 终态：生成失败
        case AiSessionStreamEventEnum.ERROR:
          state.finished = true
          clearStopTimer()
          assistantMessage.status = AiSessionMessageStatusEnum.FAILED
          assistantMessage.errorMessage = event.data ? String(event.data) : undefined
          break
        // 其它事件：忽略
      }
    },
    // 请求失败：交给 runStream 判断是否续传
    onError: () => {},
    onClose: () => {},
  }
}

/** 回读数据库中的助手消息：已终态时以数据库为准；仍在生成时只同步状态，保留已收到的内容 */
async function reconcileMessage(assistantMessage: AiSessionMessageItem, seq: number) {
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  const saved = list?.find(item => item.id === assistantMessage.id)
  if (seq !== streamSeq || !saved) {
    return false
  }
  if (saved.status === AiSessionMessageStatusEnum.GENERATING) {
    // 例如传输层 ERROR：服务端仍在生成，恢复为可续传
    assistantMessage.status = saved.status
    assistantMessage.errorMessage = undefined
    return false
  }
  Object.assign(assistantMessage, saved, { interrupted: false, errorMessage: undefined })
  return true
}

/** 停止接收：切换会话、离开页面时使用，服务端继续生成 */
function stopStream() {
  messageLoading.value = false
  if (streamingMessage?.status === AiSessionMessageStatusEnum.GENERATING) {
    streamingMessage.interrupted = true
  }
  streamSeq++
  resetStop()
  streamController?.abort()
  streamController = undefined
  streamingMessage = undefined
  streaming.value = false
}

/** 停止生成：消息落库前点击时先记录，收到 stream 事件后再提交 */
function handleStop() {
  const assistantMessage = streamingMessage
  if (stopRequested.value || !assistantMessage || assistantMessage.status !== AiSessionMessageStatusEnum.GENERATING) {
    return
  }
  stopRequested.value = true
  const seq = streamSeq
  if (assistantMessage.id > 0) {
    submitStop(seq)
    return
  }
  stopTimer = setTimeout(() => {
    stopTimer = undefined
    if (seq === streamSeq && stopRequested.value && !stopSubmitted) {
      toast.warning('消息尚未提交，停止请求等待中，请勿重复发送')
    }
  }, STOP_CONFIRM_DELAY_MS)
}

/** 提交停止请求，继续接收 SSE 直到服务端终态 */
async function submitStop(seq: number) {
  const assistantMessage = streamingMessage
  if (seq !== streamSeq || !assistantMessage || stopSubmitted) {
    return
  }
  stopSubmitted = true
  clearStopTimer()
  try {
    await stopSessionMessageMy(assistantMessage.sessionId)
  } catch {
    if (seq === streamSeq && stopRequested.value) {
      resetStop()
      toast.error('停止失败，本次生成仍在继续，请重试')
    }
    return
  }
  if (seq !== streamSeq || !stopRequested.value) {
    return
  }
  // 长时间未收到终态时，回读确认
  stopTimer = setTimeout(() => confirmStop(assistantMessage, seq), STOP_CONFIRM_DELAY_MS)
}

/** 确认停止结果：数据库已终态时关闭连接，由 runStream 收尾 */
async function confirmStop(assistantMessage: AiSessionMessageItem, seq: number) {
  stopTimer = undefined
  const confirmed = await reconcileMessage(assistantMessage, seq)
  if (seq !== streamSeq || !stopRequested.value) {
    return
  }
  if (confirmed) {
    streamController?.abort()
  } else {
    toast.warning('停止请求已提交，仍在等待服务端确认，可稍后重新打开该会话查看')
  }
}

/** 复位停止状态 */
function resetStop() {
  stopRequested.value = false
  stopSubmitted = false
  clearStopTimer()
}

/** 清除停止等待的定时器 */
function clearStopTimer() {
  if (stopTimer) {
    clearTimeout(stopTimer)
    stopTimer = undefined
  }
}

// ==================== 初始化 ====================

let initialized = false // 是否已初始化

/** 初始化 */
onMounted(async () => {
  if (props.intent === 'sessions') {
    sessionListVisible.value = true
  }
  getSimpleModelList(AiModelTypeEnum.CHAT).then(list => (chatModelList.value = list))
  await Promise.all([getAgentList(), getSessionList()])
  const sessionId = parseId(props.id)
  if (sessionId) {
    // 页面带会话编号时，回到该会话，并加载它的 Agent
    if (sessionList.value.some(item => item.id === sessionId)) {
      selectSession(sessionId)
    } else {
      toast.warning('指定的会话不存在或已被删除')
    }
  }
  // 否则是新会话空白页：页面指定的 Agent，默认使用通用助手
  if (!activeSessionId.value) {
    const agentId = activeAgent.value ? undefined : resolveInitialAgentId()
    if (agentId) {
      selectAgent(agentId)
    } else {
      pagingRef.value?.reload()
    }
  }
  initialized = true
})

/** 返回本页：恢复断线后中断的接收 */
onShow(() => {
  if (!initialized) {
    return
  }
  if (activeSessionId.value && !streaming.value && !messageLoading.value && hasInterruptedMessage()) {
    selectSession(activeSessionId.value)
  }
})

/** 离开页面：只断开接收，不终止生成 */
onUnload(() => {
  pageActive = false
  stopStream()
})
</script>
