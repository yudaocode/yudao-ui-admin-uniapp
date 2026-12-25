<!-- Agent 会话聊天页 -->
<script lang="ts" setup>
import type { AiAgentRespVO } from '@/api/ai/agent'
import type { AiModelRespVO } from '@/api/ai/model/model'
import type { AiSessionRespVO } from '@/api/ai/session'
import type {
  AiSessionMessageAnswerReqVO,
  AiSessionMessageRespVO,
  SessionMessageAsk,
  SessionMessagePart,
  SessionStreamEvent,
  SessionStreamHandlers,
} from '@/api/ai/session/message'
import type { AiSessionMessageItem, SessionSourceType } from '@/pages-ai/utils'

import { onShow, onUnload } from '@dcloudio/uni-app'
import { computed, nextTick, onMounted, provide, reactive, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSimpleAgentList } from '@/api/ai/agent'
import { getSimpleModelList } from '@/api/ai/model/model'
import {
  createSessionMy,
  deleteSessionMy,
  getSessionMyList,
  updateSessionModelMy,
  updateSessionMy,
} from '@/api/ai/session'
import {
  answerSessionMessage,
  confirmSessionMessageTool,
  getSessionMessageMyList,
  resumeSessionMessageStream,
  sendSessionMessageStream,
  stopSessionMessageMy,
} from '@/api/ai/session/message'
import { createSseController } from '@/http/sse'
import {
  AI_SESSION_SUB_AGENT_KEY,
  AI_SHOW_TOOL_PROCESS_KEY,
  getReasoningLevels,
  getSessionMessageText,
  getSessionSubAgents,
  isSessionSummaryMessage,
  resolveReasoningLevel,
} from '@/pages-ai/utils'
import { navigateBackPlus } from '@/utils'
import {
  AiAgentModeEnum,
  AiModelTypeEnum,
  AiSessionCompactionStatusEnum,
  AiSessionMessagePartTypeEnum,
  AiSessionMessageRoleEnum,
  AiSessionMessageStatusEnum,
  AiSessionSourceTypeEnum,
  AiSessionStreamEventEnum,
  AiToolCallStatusEnum,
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
import SubAgentPopup from './modules/sub-agent-popup.vue'
import WorkspacePopup from './modules/workspace-popup.vue'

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
const MAX_RESUME_ATTEMPTS = 3 // 断线后连续没有收到新事件时，最多自动续传的次数
const RESUME_DELAY_MS = 500 // 续传的等待基数，单位：毫秒
const STOP_CONFIRM_DELAY_MS = 30_000 // 停止后等待终态的时长，超时回读确认，单位：毫秒

const toast = useToast()
const dialog = useDialog()
const activeSessionId = ref<number>() // 当前选中的会话编号，为空表示新会话
const memoryRef = ref<InstanceType<typeof MemoryPopup>>() // 长期记忆弹窗
const draftModelId = ref<number>() // 新会话（尚未创建）选择的模型
const messageList = ref<AiSessionMessageItem[]>([]) // 消息列表，最新在前
const latestMessage = computed(() => messageList.value.find(item => !isSessionSummaryMessage(item))) // 最新一条普通消息：上下文摘要排在本轮回复之后，不算最新一条
const pagingRef = ref<ZPagingRef<AiSessionMessageItem>>()
const cellStyle = ref<Record<string, string>>({ transform: 'scaleY(-1)' }) // 聊天记录模式单元格倒置样式
const messageLoading = ref(false)
const sourceTarget = ref<AiSessionMessageItem>() // 来源弹窗查看的消息
const streaming = ref(false)
const stopRequested = ref(false) // 是否已点击停止，等待服务端终态

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

// ==================== Agent ====================

const agentList = ref<AiAgentRespVO[]>([])
const agentLoading = ref(false)
const activeAgentId = ref<number>()
const activeAgent = computed(() => agentList.value.find(item => item.id === activeAgentId.value))
const activeAgentRemote = computed(() => activeAgent.value?.agentMode === AiAgentModeEnum.A2A) // 当前 Agent 是否为远端 A2A：由对方运行，本地的会话模型、思考档位、联网搜索、附件都不生效
const agentPickerVisible = ref(false)

// 是否展示工具调用的入参与结果：按当前 Agent 的设置，提供给工具片段；Agent 不在列表里时按展示
provide(AI_SHOW_TOOL_PROCESS_KEY, computed(() => activeAgent.value?.showToolProcess !== false))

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

const sessionList = ref<AiSessionRespVO[]>([])
const sessionLoading = ref(false)
const sessionListVisible = ref(false)
const activeSession = computed(() => sessionList.value.find(item => item.id === activeSessionId.value))
const menuVisible = ref(false) // 左上角菜单显示状态
const sessionActionVisible = ref(false)
const actionSession = ref<AiSessionRespVO>()
const menuActions = computed(() => {
  const actions: { name: string, value: string }[] = [{ name: '新会话', value: 'new' }]
  if (workspaceEnabled.value) {
    actions.push({ name: '工作空间', value: 'workspace' })
  }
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
}) // 左上角菜单
const workspaceEnabled = computed(() => !!(activeAgent.value?.sandboxConfigId || activeSession.value?.sandboxInstanceId)) // 是否提供工作空间：Agent 开启了代码沙箱，或会话已有沙箱实例
const sessionActions = computed(() => [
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
    return handleSessionDelete(session)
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

/** 左上角菜单 */
function handleMenuSelect({ item }: { item: { value: string } }) {
  if (item.value === 'new') {
    handleNewSession()
  } else if (item.value === 'workspace') {
    workspaceVisible.value = true
  } else if (item.value === 'memory') {
    memoryRef.value?.open()
  } else if (item.value === 'pin' && activeSession.value) {
    handleSessionPin(activeSession.value)
  } else if (item.value === 'delete' && activeSession.value) {
    return handleSessionDelete(activeSession.value)
  }
}

// ==================== 输入区：模型、思考档位、联网、附件 ====================

const prompt = ref('') // 输入框内容
const attachmentUrls = ref<string[]>([]) // 本轮附件
const webSearch = ref(false)
const currentModelId = computed(() => activeSessionId.value ? activeSession.value?.modelId : draftModelId.value) // 当前选中的会话模型
const chatModelList = ref<AiModelRespVO[]>([]) // 对话模型列表，用于读取思考档位
const reasoningLevel = ref<string>() // 本轮思考档位
const effectiveModel = computed(() => {
  const modelId = currentModelId.value || activeAgent.value?.modelId
  return chatModelList.value.find(item => item.id === modelId)
}) // 生效模型：会话改选的模型优先，否则 Agent 默认模型
const reasoningLevels = computed(() => getReasoningLevels(effectiveModel.value?.reasoningConfig)) // 生效模型可选的思考档位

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

/** 加载消息列表：接口按编号正序返回，转为最新在前交给聊天记录模式；自动续传生成中的助手消息，否则按需跟随 */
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
    return
  }
  // 没有生成中的回复：有后台子 Agent 时跟随，接收它结束后的新回复
  syncFollow()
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
  return !(streaming.value && latestMessage.value?.id === item.id)
}

/** 最新一条已结束（非生成中）的助手消息可重新生成 */
function canRegenerate(item: AiSessionMessageItem) {
  if (streaming.value || submittingContinuation.value || item.role !== AiSessionMessageRoleEnum.ASSISTANT || item.id < 0) {
    return false
  }
  if (item.status === AiSessionMessageStatusEnum.GENERATING) {
    return false
  }
  return latestMessage.value?.id === item.id
}

/** 最新一条用户消息可编辑后重发 */
function canEdit(item: AiSessionMessageItem) {
  if (streaming.value || submittingContinuation.value || item.role !== AiSessionMessageRoleEnum.USER) {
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

// ==================== 提问回答、工具调用确认 ====================

const confirmingTool = ref<{ messageId: number, partId: string }>() // 正在提交确认的工具调用
const answeringMessageId = ref<number>() // 正在提交回答的提问所在的助手消息编号
const submittingContinuation = computed(() => !!confirmingTool.value || answeringMessageId.value !== undefined) // 是否正在提交回答、确认：与发送、重新生成、编辑重发互斥

/** 提问、待确认的工具调用是否可以回答、允许、拒绝：只有会话里最新一条已结束的回复可以 */
function canConfirmTool(item: AiSessionMessageItem) {
  return !streaming.value && item.id > 0 && item.status === AiSessionMessageStatusEnum.SUCCESS
    && latestMessage.value?.id === item.id
}

/** 提问、待确认的工具调用是否已失效：所在回复已停止、失败，或之后已有新消息；生成中的不算 */
function isToolConfirmExpired(item: AiSessionMessageItem) {
  return item.status !== AiSessionMessageStatusEnum.GENERATING
    && (item.status !== AiSessionMessageStatusEnum.SUCCESS || latestMessage.value?.id !== item.id)
}

/** 回答提问的参数：逐题回答或跳过；续接的模型、联网、思考档位由服务端按本轮原提问的快照还原 */
function buildAnswerData(askMessage: AiSessionMessageItem, ask: SessionMessageAsk, answers: AiSessionMessageAnswerReqVO['answers']): AiSessionMessageAnswerReqVO {
  return {
    messageId: askMessage.id,
    toolCallId: ask.toolCallId,
    answers,
  }
}

/** 允许、拒绝待确认的工具调用：允许时续接先执行工具，再接收之后的回复 */
async function handleToolConfirm(toolMessage: AiSessionMessageItem, part: SessionMessagePart, approved: boolean) {
  if (streaming.value || submittingContinuation.value || !activeSessionId.value) {
    return
  }
  confirmingTool.value = { messageId: toolMessage.id, partId: part.id }
  let continuation: AiSessionMessageItem | undefined
  try {
    continuation = await submitContinuation(
      () => confirmSessionMessageTool({ messageId: toolMessage.id, partId: part.id, approved }, true),
      '确认提交失败，请稍后重试',
      (continuationMessageId) => {
        if (part.toolCall?.ask) {
          part.toolCall.ask.continuationMessageId = continuationMessageId
        }
      },
    )
  } finally {
    confirmingTool.value = undefined
  }
  await receiveContinuation(continuation)
}

/** 回答（或跳过）提问 */
async function handleAnswer(askMessage: AiSessionMessageItem, ask: SessionMessageAsk, answers: AiSessionMessageAnswerReqVO['answers']) {
  if (streaming.value || submittingContinuation.value || !activeSessionId.value) {
    return
  }
  answeringMessageId.value = askMessage.id
  let continuation: AiSessionMessageItem | undefined
  try {
    continuation = await submitContinuation(
      () => answerSessionMessage(buildAnswerData(askMessage, ask, answers), true),
      '回答提交失败，请稍后重试',
      continuationMessageId => (ask.continuationMessageId = continuationMessageId),
    )
  } finally {
    answeringMessageId.value = undefined
  }
  await receiveContinuation(continuation)
}

/**
 * 提交回答、工具确认：普通请求登记 → 回读消息列表，以服务端保存的为准；返回续接消息，由 receiveContinuation 复用续传接口接收
 *
 * 1. 提交失败时保持待回答、待确认，可直接重试；已保存但投递失败时，重试会重新投递同一条续接消息
 * 2. 重复提交（上次响应丢失、另一个页面已处理）时服务端不改写，所以以回读结果展示，不用本次填写的内容
 * 3. 提交期间切换了会话：不提示、不改动当前会话，切回时以服务端为准加载
 *
 * @param submit 提交，返回续接消息编号
 * @param failMessage 提交失败、没有错误信息时的提示
 * @param onListFail 回读失败时记下续接消息编号，续传时据此重新提交同一回答、决定
 */
async function submitContinuation(
  submit: () => Promise<number>,
  failMessage: string,
  onListFail: (continuationMessageId: number) => void,
): Promise<AiSessionMessageItem | undefined> {
  const sessionId = activeSessionId.value!
  // 1. 提交
  let continuationMessageId: number
  try {
    continuationMessageId = await submit()
  } catch (error: any) {
    if (sessionId === activeSessionId.value) {
      // 业务失败时请求层 reject CommonResult，HTTP 失败时 reject 原始响应
      toast.error(error?.msg || error?.data?.msg || error?.message || failMessage)
    }
    return undefined
  }

  // 2. 回读消息列表：提问、确认以服务端保存的展示，续接消息以服务端状态为准
  const list = await getSessionMessageMyList(sessionId).catch(() => undefined)
  // 已切换会话，或期间已有接收
  if (sessionId !== activeSessionId.value || streaming.value) {
    return undefined
  }
  if (list) {
    // 已有消息原地更新，保留响应式对象
    list.forEach((saved) => {
      const item = messageList.value.find(message => message.id === saved.id)
      if (item) {
        Object.assign(item, saved, { interrupted: false, errorMessage: undefined })
      }
    })
  } else {
    onListFail(continuationMessageId)
  }
  let continuation = messageList.value.find(item => item.id === continuationMessageId)
  if (!continuation) {
    const saved = list?.find(item => item.id === continuationMessageId)
    pagingRef.value?.addChatRecordData(reactive<AiSessionMessageItem>(saved || {
      id: continuationMessageId,
      sessionId,
      role: AiSessionMessageRoleEnum.ASSISTANT,
      parts: [],
      status: AiSessionMessageStatusEnum.GENERATING,
      createTime: new Date(),
    }))
    await nextTick()
    // 取回列表中的响应式对象，保证视图更新
    continuation = messageList.value.find(item => item.id === continuationMessageId)
  }
  return continuation
}

/** 接收续接消息：仍在生成时走续传接口，从头接收；已结束的（另一个页面已续接完）直接展示 */
async function receiveContinuation(continuation?: AiSessionMessageItem) {
  if (continuation?.status !== AiSessionMessageStatusEnum.GENERATING) {
    return
  }
  // 提交返回时已离开页面：不在后台打开连接
  if (!pageActive) {
    continuation.interrupted = true
    return
  }
  await resumeMessage(continuation)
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

// ==================== 工作空间 ====================

const workspaceVisible = ref(false) // 是否展示工作空间
const workspaceRef = ref<InstanceType<typeof WorkspacePopup>>()
let workspaceRefreshTimer: ReturnType<typeof setTimeout> | undefined // 工作空间刷新的合并定时器

/** 刷新工作空间：工具执行结束、一轮回复结束后调用，合并短时间内的多次；未打开时不刷新 */
function refreshWorkspace() {
  if (workspaceRefreshTimer) {
    clearTimeout(workspaceRefreshTimer)
  }
  workspaceRefreshTimer = setTimeout(() => {
    workspaceRefreshTimer = undefined
    if (workspaceVisible.value) {
      workspaceRef.value?.refresh()
    }
  }, 800)
}

/** 一轮回复结束：刷新工作空间 */
watch(streaming, (value, oldValue) => {
  if (oldValue && !value) {
    refreshWorkspace()
  }
})

// ==================== 子 Agent ====================

const subAgentRef = ref<InstanceType<typeof SubAgentPopup>>() // 子会话只读弹窗：放在列表外，不受聊天记录倒置影响
const subAgentVersion = ref(0) // 收到子 Agent 结束、会话更新的次数：子会话弹窗按它回读

// 子 Agent 卡片（含子会话弹窗里下一层的）按它打开只读子会话
provide(AI_SESSION_SUB_AGENT_KEY, {
  open: (sessionId, title) => subAgentRef.value?.open(sessionId, title),
})

// ==================== 发送与流式接收 ====================

let stopSubmitted = false
let stopTimer: ReturnType<typeof setTimeout> | undefined // 停止等待的定时器
let streamController: AbortController | undefined // 当前这一轮的 SSE 中止控制器
let streamingMessage: AiSessionMessageItem | undefined // 当前接收的助手消息
let streamSeq = 0 // 流序号，用于丢弃过期流的事件
const compactingMessageId = ref<number>() // 正在整理上下文的助手消息编号

/**
 * 一条 SSE 连接：正文与跟随先后复用同一条，事件交给当前的处理方
 *
 * 根会话的发送、续传：回复结束后仍有后台子 Agent、或可能自动续轮时服务端不关闭，同一连接继续下发子 Agent 结束（subagent_done）
 * 与之后的新回复（stream 带新的助手消息编号，之后照常 delta、part、done），都没有时下发 idle 后关闭
 */
interface SessionConnection {
  controller: AbortController // 连接的中止控制器
  handlers: SessionStreamHandlers // 当前的处理方：接收正文时为正文回调，回复结束后换成跟随回调
  closed: Promise<void> // 连接结束（含失败），不抛出
  settled: boolean // 是否已结束
  streamed: boolean // 是否收到过服务端的 stream 事件：连接建立失败时为 false，不交给跟随
}

/** 一轮流式接收的状态 */
interface StreamState {
  messageId?: number // 助手消息编号
  lastEventId?: string // 已收到的最后一个事件编号，用于续传
  finished: boolean // 是否已收到终态
  idle?: boolean // 是否未收到终态就收到 idle：服务端没有后续，连接随即关闭
  onFinished?: () => void // 收到终态时的回调：结束这一轮
}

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
  if (streaming.value || submittingContinuation.value || !activeAgentId.value) {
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
  const createTime = new Date(now)
  const userMessage = reactive<AiSessionMessageItem>({
    id: -now,
    sessionId,
    role: AiSessionMessageRoleEnum.USER,
    parts: [{ id: 'p1', type: AiSessionMessagePartTypeEnum.TEXT, text: content }],
    status: AiSessionMessageStatusEnum.SUCCESS,
    attachments: attachments?.map(url => ({ name: getFileNameFromUrl(url), url })),
    createTime,
  })
  const assistantMessage = reactive<AiSessionMessageItem>({
    id: -now - 1,
    sessionId,
    role: AiSessionMessageRoleEnum.ASSISTANT,
    parts: [],
    status: AiSessionMessageStatusEnum.GENERATING,
    createTime,
  })
  // 按时间正序传入，z-paging 会插入到列表最前（底部）并滚动到底部
  pagingRef.value?.addChatRecordData([userMessage, assistantMessage])

  // 4. 流式接收
  await runStream(assistantMessage, (controller, handlers) => sendSessionMessageStream({
    sessionId,
    content,
    webSearch: webSearch.value && !activeAgentRemote.value && !!activeAgent.value?.webSearchEnabled,
    attachmentUrls: attachments,
    reasoningLevel: activeAgentRemote.value ? undefined : resolveReasoningLevel(effectiveModel.value?.reasoningConfig, reasoningLevel.value),
  }, controller, handlers))
}

/** 续传助手消息：回答提问、确认工具的续接消息，续传前再次提交同一回答、决定（服务端不改写），还没开始执行时重新投递；失败不影响续传 */
async function resumeMessage(assistantMessage: AiSessionMessageItem) {
  assistantMessage.parts = []
  assistantMessage.chunks = undefined
  assistantMessage.webSearchPages = undefined
  assistantMessage.interrupted = false
  const askMessage = messageList.value.find(item => item.parts?.some(part =>
    part.toolCall?.ask?.continuationMessageId === assistantMessage.id))
  const askPart = askMessage?.parts.find(part => part.toolCall?.ask?.continuationMessageId === assistantMessage.id)
  const ask = askPart?.toolCall?.ask
  await runStream(assistantMessage, async (controller, handlers) => {
    if (askMessage && askPart && ask?.confirm && ask.approved != null) {
      await confirmSessionMessageTool({ messageId: askMessage.id, partId: askPart.id, approved: ask.approved }, true)
        .catch(() => {})
      if (controller.signal.aborted) {
        return
      }
    } else if (askMessage && ask && !ask.confirm && ask.answers?.length) {
      await answerSessionMessage(buildAnswerData(askMessage, ask, ask.answers), true)
        .catch(() => {})
      if (controller.signal.aborted) {
        return
      }
    }
    return resumeSessionMessageStream(assistantMessage.id, undefined, controller, handlers)
  })
}

/**
 * 执行流式接收，意外断线时自动续传。回复到终态即结束这一轮、恢复输入；连接仍开着时交给跟随，同一连接继续接收子 Agent 结束与新的回复
 *
 * @param adopted 跟随中收到新的回复时沿用的连接；为空时按 open 新建
 */
async function runStream(
  assistantMessage: AiSessionMessageItem,
  open: (controller: AbortController, handlers: SessionStreamHandlers) => Promise<void>,
  adopted?: SessionConnection,
) {
  // 同一界面最多一条流：打开正文前先断开跟随（沿用的连接已由 adoptStream 摘下，不会断开）
  stopFollow()
  const seq = ++streamSeq
  const sessionId = assistantMessage.sessionId
  resetStop()
  streaming.value = true
  streamingMessage = assistantMessage
  // 流状态
  const state: StreamState = {
    messageId: assistantMessage.id > 0 ? assistantMessage.id : undefined,
    lastEventId: undefined,
    finished: false,
  }
  const handlers = createStreamHandlers(assistantMessage, state, seq)
  // 当前的连接：沿用时同步换上正文回调，之后同一批到达的增量不会落到跟随上
  let connection = adopted
  if (connection) {
    connection.handlers = handlers
    streamController = connection.controller
  }
  // 回复到终态：结束这一轮；连接仍开着时交给跟随
  let followed = false
  let endRound = () => {}
  const roundEnded = new Promise<void>(resolve => (endRound = resolve))
  state.onFinished = () => {
    followed = !!connection && handOverFollow(connection, sessionId)
    endRound()
  }
  let opener = open
  let attempts = 0 // 连续没有收到新事件的续传次数
  let confirmed = false // 数据库是否已确认终态
  try {
    while (true) {
      if (!connection) {
        const controller = createSseController()
        streamController = controller
        connection = openConnection(controller, opener)
        connection.handlers = handlers
      }
      const fromEventId = state.lastEventId // 本次连接开始时的续传位置
      // 异常已在 openConnection 中吞掉，交给下方续传判断
      await Promise.race([connection.closed, roundEnded])
      if (!state.finished) {
        connection = undefined
      }
      // 已切换会话、离开页面，或跟随已接手下一条回复
      if (seq !== streamSeq) {
        break
      }
      // 已收到终态：不再续传
      if (state.finished) {
        break
      }
      // 服务端已下发 idle、这一条却没有终态（例如续传位置已是终帧）：不当作断线续传，回读数据库终态收尾
      if (state.idle) {
        confirmed = await reconcileMessage(assistantMessage, seq)
        if (!confirmed && seq === streamSeq && assistantMessage.status === AiSessionMessageStatusEnum.GENERATING) {
          assistantMessage.interrupted = true
          toast.warning('连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看')
        }
        break
      }
      // 已请求停止：不再续传，回读数据库终态，避免把连接关闭当作停止
      if (stopRequested.value) {
        confirmed = await reconcileMessage(assistantMessage, seq)
        if (!confirmed && seq === streamSeq && assistantMessage.status === AiSessionMessageStatusEnum.GENERATING) {
          assistantMessage.interrupted = true
          toast.warning('连接已中断，停止结果尚未确认，请稍后重新打开该会话查看')
        }
        break
      }
      // 本次连接收到了续传位置之后的事件：生成仍在前进（例如单次连接到期由服务端关闭），续传次数清零。
      // stream、空闲 ping 不带事件编号，重复下发的旧编号不会推进续传位置，只收到它们的连接不算前进，建连即失败、读取连续失败仍按上限放弃
      if (isStreamEventAfter(state.lastEventId, fromEventId)) {
        attempts = 0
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
    // 已到终态、没有交给跟随（例如已切换会话）：断开仍开着的连接
    if (connection && !followed) {
      connection.controller.abort()
    }
  } finally {
    // 仍是当前这一轮时才复位
    if (seq === streamSeq) {
      resetStop()
      streaming.value = false
      streamController = undefined
      streamingMessage = undefined
      compactingMessageId.value = undefined
    }
  }
  // 收到终态：输入已放开，再回读数据库终态，不阻塞下一轮发送、回答
  if (state.finished && state.messageId) {
    confirmed = await finishMessage(assistantMessage)
  }
  if ((state.finished || confirmed) && pageActive && sessionId === activeSessionId.value) {
    await getSessionList()
  }
}

/** 创建 SSE 回调 */
function createStreamHandlers(assistantMessage: AiSessionMessageItem, state: StreamState, seq: number): SessionStreamHandlers {
  return {
    onEvent: (event) => {
      // 已切换、已到终态（连接没有交给跟随时，之后的事件不属于这条消息）：丢弃
      if (seq !== streamSeq || state.finished) {
        return
      }
      // 带编号的事件：晚于本轮游标才处理并推进（续传用），旧号、同号是重放，丢弃；不带编号的照常处理
      if (event.id) {
        if (!isStreamEventAfter(event.id, state.lastEventId)) {
          return
        }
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
          // 工具执行结束：可能写了文件，刷新工作空间
          if (part.toolCall && part.toolCall.status !== AiToolCallStatusEnum.RUNNING) {
            refreshWorkspace()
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
        // 上下文压缩：开始时显示整理进度，结束时清除；摘要成功落库时把摘要卡接到本轮回复之后
        case AiSessionStreamEventEnum.COMPACTION: {
          const started = event.data?.status === AiSessionCompactionStatusEnum.STARTED
          compactingMessageId.value = started ? assistantMessage.id : undefined
          const summaryMessageId = started ? undefined : parseId(event.data?.summaryMessageId)
          if (summaryMessageId) {
            appendSummaryMessage(assistantMessage, summaryMessageId)
          }
          break
        }
        // 终态：生成结束
        case AiSessionStreamEventEnum.DONE:
          state.finished = true
          compactingMessageId.value = undefined
          clearStopTimer()
          // 终态随 done 同步写上：同一连接的下一条回复会立即接手，不能等回读；已请求停止时回读以数据库为准
          if (assistantMessage.status === AiSessionMessageStatusEnum.GENERATING) {
            assistantMessage.status = event.data?.status
              ?? (stopRequested.value ? AiSessionMessageStatusEnum.STOPPED : AiSessionMessageStatusEnum.SUCCESS)
          }
          state.onFinished?.()
          break
        // 终态：生成失败
        case AiSessionStreamEventEnum.ERROR:
          state.finished = true
          compactingMessageId.value = undefined
          clearStopTimer()
          assistantMessage.status = AiSessionMessageStatusEnum.FAILED
          assistantMessage.errorMessage = event.data ? String(event.data) : undefined
          state.onFinished?.()
          break
        // 没有后续（这一条没有终态时才会收到）：服务端随即关闭；由 runStream 回读收尾，之后不再跟随
        case AiSessionStreamEventEnum.IDLE:
          state.idle = true
          followSessionId = assistantMessage.sessionId
          followIdle = true
          break
        // 子 Agent 结束（例如本轮同步执行的）：不带事件编号，不影响续传位置；更新卡片，子会话弹窗随即回读
        case AiSessionStreamEventEnum.SUBAGENT_DONE:
          applySubAgent(event.data)
          break
        // 其它事件：忽略
      }
    },
    // 请求失败：交给 runStream 判断是否续传
    onError: () => {},
    onClose: () => {},
  }
}

/** 事件编号（Redis 结果流条目编号「毫秒时间戳-序号」）是否晚于续传位置；续传位置为空时，合法编号即晚于；无法解析的不算晚于 */
function isStreamEventAfter(eventId: string | undefined, fromEventId: string | undefined) {
  const parse = (id?: string): number[] => (id && /^\d+-\d+$/.test(id) ? id.split('-').map(Number) : [])
  const [time, sequence] = parse(eventId)
  if (time === undefined || sequence === undefined) {
    return false
  }
  if (!fromEventId) {
    return true
  }
  const [fromTime, fromSequence] = parse(fromEventId)
  if (fromTime === undefined || fromSequence === undefined) {
    return false
  }
  return time > fromTime || (time === fromTime && sequence > fromSequence)
}

/** 读取摘要消息并接到本轮回复之后：摘要正文不走流，从消息列表读取；已在列表中时不重复读取 */
async function appendSummaryMessage(assistantMessage: AiSessionMessageItem, summaryMessageId: number) {
  if (messageList.value.some(item => item.id === summaryMessageId)) {
    return
  }
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  mergeSummaryMessages(assistantMessage, list)
}

/**
 * 把同一轮的摘要卡接到助手回复之后：按真实的消息顺序，紧跟在触发它的那一轮回复之后，按摘要编号去重。
 * 列表最新在前，摘要插在该回复的前面（更新的一侧）；只作用于当前会话、且该回复仍在列表中，切换会话后的回读结果丢弃
 */
function mergeSummaryMessages(assistantMessage: AiSessionMessageItem, list?: AiSessionMessageRespVO[]) {
  const start = list?.findIndex(item => item.id === assistantMessage.id) ?? -1
  let index = messageList.value.findIndex(item => item.id === assistantMessage.id)
  if (!list || start < 0 || index < 0 || !pageActive || assistantMessage.sessionId !== activeSessionId.value) {
    return
  }
  const merged = [...messageList.value]
  let changed = false
  for (let i = start + 1; i < list.length && isSessionSummaryMessage(list[i]); i++) {
    const summary = list[i]
    const existIndex = merged.findIndex(item => item.id === summary.id)
    if (existIndex >= 0) {
      index = Math.min(index, existIndex)
      continue
    }
    merged.splice(index, 0, reactive<AiSessionMessageItem>(summary))
    changed = true
  }
  if (changed) {
    pagingRef.value?.resetTotalData(merged)
  }
}

/** 子 Agent 结束：更新卡片的状态与 Token，不回读消息列表；打开着的子会话弹窗随即回读 */
function applySubAgent(data: SessionStreamEvent['data']) {
  const sessionId = parseId(data?.sessionId)
  messageList.value.forEach(item => getSessionSubAgents(item).forEach((subAgent) => {
    if (subAgent.sessionId === sessionId) {
      subAgent.status = data.status
      subAgent.totalTokens = data.totalTokens
    }
  }))
  subAgentVersion.value++
}

/**
 * 回读到的消息保留本地已结束的子 Agent 卡片：子 Agent 结束后不会再回到生成中，
 * 发出较早、返回较晚的回读不能把已收到 subagent_done 的卡片退回生成中
 */
function keepFinishedSubAgents<T extends Pick<AiSessionMessageRespVO, 'parts'>>(messages: T[]): T[] {
  const finished = new Map(messageList.value
    .flatMap(item => getSessionSubAgents(item))
    .filter(subAgent => subAgent.status !== undefined && subAgent.status !== AiSessionMessageStatusEnum.GENERATING)
    .map(subAgent => [subAgent.sessionId, subAgent]))
  messages.forEach(message => getSessionSubAgents(message).forEach((subAgent) => {
    const local = finished.get(subAgent.sessionId)
    if (local && subAgent.status === AiSessionMessageStatusEnum.GENERATING) {
      subAgent.status = local.status
      subAgent.totalTokens = local.totalTokens
    }
  }))
  return messages
}

/** 回读数据库中的助手消息：已终态时以数据库为准；仍在生成时只同步状态，保留已收到的内容 */
async function reconcileMessage(assistantMessage: AiSessionMessageItem, seq: number) {
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  // 顺带补上本轮的摘要卡：压缩结束事件丢失时也能在终态回读时出现
  mergeSummaryMessages(assistantMessage, list)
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
  // 库中已失败：保留本轮 SSE 给出的失败提示，它不落库；已完成、已停止时清除
  const errorMessage = saved.status === AiSessionMessageStatusEnum.FAILED ? assistantMessage.errorMessage : undefined
  Object.assign(assistantMessage, keepFinishedSubAgents([saved])[0], { interrupted: false, errorMessage })
  return true
}

/**
 * 回复收到终态后回读数据库：以数据库为准替换这一条（最终的分块、用量），补上本轮的摘要卡，避免把传输层的 error 当作生成结束。
 * 只作用于这条消息，之后的回复由跟随连接转发；回读期间切换了会话、它又开始接收时丢弃，不覆盖新的一轮
 */
async function finishMessage(assistantMessage: AiSessionMessageItem) {
  const list = await getSessionMessageMyList(assistantMessage.sessionId).catch(() => undefined)
  if (!list || !pageActive || streamingMessage === assistantMessage || assistantMessage.sessionId !== activeSessionId.value) {
    return false
  }
  mergeSummaryMessages(assistantMessage, list)
  const saved = list.find(item => item.id === assistantMessage.id)
  if (!saved) {
    return false
  }
  // 服务端仍在生成（例如传输层 error）：标记中断，由重新打开会话时续传
  if (saved.status === AiSessionMessageStatusEnum.GENERATING) {
    if (!assistantMessage.interrupted) {
      Object.assign(assistantMessage, { status: saved.status, errorMessage: undefined, interrupted: true })
      toast.warning('连接已中断，服务端可能仍在生成，请稍后重新打开该会话查看')
    }
    return false
  }
  const errorMessage = saved.status === AiSessionMessageStatusEnum.FAILED ? assistantMessage.errorMessage : undefined
  Object.assign(assistantMessage, keepFinishedSubAgents([saved])[0], { interrupted: false, errorMessage })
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
  stopFollow()
  streamController?.abort()
  streamController = undefined
  streamingMessage = undefined
  streaming.value = false
  compactingMessageId.value = undefined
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
    await stopSessionMessageMy(assistantMessage.id, assistantMessage.sessionId)
  } catch {
    // 复位停止状态，本次生成继续
    if (seq === streamSeq && stopRequested.value) {
      resetStop()
    }
    return
  }
  if (seq !== streamSeq || !stopRequested.value) {
    return
  }
  // 长时间未收到终态时，回读确认
  stopTimer = setTimeout(() => confirmStop(assistantMessage, seq), STOP_CONFIRM_DELAY_MS)
}

/** 确认停止结果：数据库已终态时关闭连接，由 runStream 收尾；正在整理上下文时停止要等整理结束后才生效，继续等待 */
async function confirmStop(assistantMessage: AiSessionMessageItem, seq: number) {
  stopTimer = undefined
  const confirmed = await reconcileMessage(assistantMessage, seq)
  if (seq !== streamSeq || !stopRequested.value) {
    return
  }
  if (confirmed) {
    streamController?.abort()
  } else if (compactingMessageId.value !== undefined) {
    stopTimer = setTimeout(() => confirmStop(assistantMessage, seq), STOP_CONFIRM_DELAY_MS)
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

// ==================== 跟随会话：后台子 Agent、自动续轮 ====================

const FOLLOW_RETRY_INTERVAL_MS = 3000 // 跟随意外断开后重连的间隔，单位：毫秒
let followConnection: SessionConnection | undefined // 跟随中的连接：回复结束后由正文连接接着跟随，或以最近一条助手消息续传新建
let followSessionId: number | undefined // 跟随中的会话编号
let followIdle = false // 服务端已下发 idle：该会话没有后续，不再跟随，直到发起新的一轮、切换会话
let followDirty = false // 跟随期间是否有没转发正文的更新（子 Agent 结束、忽略的回复），idle 时回读
let followRetryTimer: ReturnType<typeof setTimeout> | undefined // 意外断开后，回读并重新跟随的定时器
let refreshing = false // 是否正在回读消息列表

/** 打开 SSE 连接：返回后由调用方同步设置 handlers，连接建立后才会回调 */
function openConnection(
  controller: AbortController,
  open: (controller: AbortController, handlers: SessionStreamHandlers) => Promise<void>,
): SessionConnection {
  const connection = { controller, settled: false, streamed: false } as SessionConnection
  // 回调都转给 connection.handlers：处理方可随时替换（正文 ⇄ 跟随），连接不变
  connection.closed = open(controller, {
    onEvent: (event) => {
      if (event.event === AiSessionStreamEventEnum.STREAM) {
        connection.streamed = true
      }
      connection.handlers?.onEvent(event)
    },
    onError: error => connection.handlers?.onError(error),
    onClose: () => connection.handlers?.onClose(),
  })
    // 失败已由 onError 处理；closed 只表示连接结束
    .catch(() => {})
    .finally(() => {
      connection.settled = true
    })
  return connection
}

/** 会话里是否有后台子 Agent：它结束后服务端可能自动续轮，需要跟随 */
function hasBackgroundSubAgent() {
  return messageList.value.some(item => item.parts?.some(part => part.toolCall?.subAgent?.background))
}

/** 按需跟随会话：空闲时会话里有后台子 Agent，以最近一条助手消息续传，同一连接接着接收之后的新回复 */
function syncFollow() {
  const sessionId = activeSessionId.value
  // 已在跟随当前会话，或服务端已告知没有后续：保持
  if (sessionId && pageActive && followSessionId === sessionId && (followConnection || followIdle)) {
    return
  }
  stopFollow()
  // 接收中、加载中：由正文连接、加载后的续传接着跟随
  if (!sessionId || !pageActive || streaming.value || messageLoading.value || !hasBackgroundSubAgent()) {
    return
  }
  // 以最近一条助手消息为起点续传：已结束的不再追加正文，服务端接着转发之后的新回复
  const anchor = messageList.value.find(item => item.role === AiSessionMessageRoleEnum.ASSISTANT && item.id > 0)
  if (!anchor) {
    return
  }
  const connection = openConnection(createSseController(), (controller, handlers) =>
    resumeSessionMessageStream(anchor.id, undefined, controller, handlers))
  connection.handlers = createFollowHandlers(connection, sessionId)
  followConnection = connection
  followSessionId = sessionId
}

/** 回复结束：连接仍开着时交给跟随，同一连接继续接收子 Agent 结束与新的回复 */
function handOverFollow(connection: SessionConnection, sessionId: number) {
  // 连接没建立、已结束或已中止，页面已卸载、切换了会话：不跟随
  if (!connection.streamed || connection.settled || connection.controller.signal.aborted
    || !pageActive || sessionId !== activeSessionId.value) {
    return false
  }
  if (followConnection && followConnection !== connection) {
    followConnection.controller.abort()
  }
  connection.handlers = createFollowHandlers(connection, sessionId)
  followConnection = connection
  followSessionId = sessionId
  followIdle = false
  followDirty = false
  return true
}

/** 跟随会话的 SSE 回调 */
function createFollowHandlers(connection: SessionConnection, sessionId: number): SessionStreamHandlers {
  let rejected = false // 会话不存在、无权限等：不再重连
  const isCurrent = () => followConnection === connection
  /** 连接结束：没有后续、被拒绝时不再跟随；意外断开时间隔后回读，再按需续传、跟随 */
  const handleEnd = () => {
    if (!isCurrent()) {
      return
    }
    followConnection = undefined
    if (followIdle || rejected) {
      followIdle = true
      return
    }
    followSessionId = undefined
    followRetryTimer = setTimeout(() => {
      followRetryTimer = undefined
      if (sessionId === activeSessionId.value && pageActive && !followConnection) {
        refreshSessionMessages()
      }
    }, FOLLOW_RETRY_INTERVAL_MS)
  }
  return {
    onEvent: (event) => {
      if (!isCurrent()) {
        return
      }
      switch (event.event) {
        // 新的回复（例如自动续轮）：同一连接交给正文接收，结束后再换回跟随。
        // 本地已结束、已中断接收的：不重新接收，其后的事件都属于它，一并忽略，idle 时回读
        case AiSessionStreamEventEnum.STREAM: {
          const messageId = parseId(event.data) as number
          const local = messageList.value.find(item => item.id === messageId)
          if (local && (local.status !== AiSessionMessageStatusEnum.GENERATING || local.interrupted)) {
            followDirty = true
            break
          }
          adoptStream(connection, sessionId, messageId)
          break
        }
        // 子 Agent 结束：更新卡片，子会话弹窗随即回读；idle 时再回读一次，以数据库为准
        case AiSessionStreamEventEnum.SUBAGENT_DONE:
          applySubAgent(event.data)
          followDirty = true
          break
        // 没有后续：服务端随即关闭，不再重连；有没转发正文的更新时回读一次，以数据库为准；打开着的子会话弹窗回读
        case AiSessionStreamEventEnum.IDLE:
          followIdle = true
          subAgentVersion.value++
          if (followDirty) {
            followDirty = false
            refreshSessionMessages()
          }
          break
        // 带事件编号的属于上面忽略的回复；不带的是连接本身被拒绝（校验失败、服务繁忙等）
        case AiSessionStreamEventEnum.ERROR:
          if (!event.id) {
            rejected = true
          }
          break
      }
    },
    onError: handleEnd,
    onClose: handleEnd,
  }
}

/** 跟随中收到新的回复（例如自动续轮）：同一连接交给正文接收，作为单独的一条消息展示；结束后再换回跟随 */
function adoptStream(connection: SessionConnection, sessionId: number, messageId: number) {
  // 1. 跟随交给正文：只摘下，不断开连接
  followConnection = undefined
  followSessionId = undefined
  followIdle = false
  if (!messageId || !pageActive || sessionId !== activeSessionId.value) {
    connection.controller.abort()
    return
  }
  // 2. 找到或追加这条助手消息，清掉回读到的部分内容
  let assistantMessage = messageList.value.find(item => item.id === messageId)
  if (assistantMessage) {
    Object.assign(assistantMessage, {
      parts: [],
      chunks: undefined,
      webSearchPages: undefined,
      status: AiSessionMessageStatusEnum.GENERATING,
      errorMessage: undefined,
      interrupted: false,
    })
  } else {
    assistantMessage = reactive<AiSessionMessageItem>({
      id: messageId,
      sessionId,
      role: AiSessionMessageRoleEnum.ASSISTANT,
      parts: [],
      status: AiSessionMessageStatusEnum.GENERATING,
      createTime: new Date(),
    })
    pagingRef.value?.addChatRecordData(assistantMessage)
  }
  // 3. 断线时按消息编号续传
  runStream(assistantMessage, (controller, handlers) =>
    resumeSessionMessageStream(messageId, undefined, controller, handlers), connection).catch(() => {})
}

/** 断开跟随 */
function stopFollow() {
  const connection = followConnection
  followConnection = undefined
  followSessionId = undefined
  followIdle = false
  followDirty = false
  connection?.controller.abort()
  if (followRetryTimer) {
    clearTimeout(followRetryTimer)
    followRetryTimer = undefined
  }
}

/** 回填发送时临时编号（负数）的用户消息：按位置取回读列表里紧挨在其回复之前的用户消息编号，避免回读时当作新消息重复追加 */
function backfillUserMessageIds(list: AiSessionMessageRespVO[]) {
  messageList.value.forEach((item, index) => {
    // 列表最新在前，前一项是这条用户消息的回复
    const reply = messageList.value[index - 1]
    if (item.id > 0 || item.role !== AiSessionMessageRoleEnum.USER || !reply || reply.id < 0) {
      return
    }
    const replyIndex = list.findIndex(saved => saved.id === reply.id)
    const saved = replyIndex > 0 ? list[replyIndex - 1] : undefined
    if (saved?.role === AiSessionMessageRoleEnum.USER) {
      item.id = saved.id
    }
  })
}

/** 回读消息列表：已有消息原地更新，新的消息按时间追加；有生成中的回复时续传接收，否则按需跟随 */
async function refreshSessionMessages() {
  const sessionId = activeSessionId.value
  if (refreshing || !sessionId || !pageActive || streaming.value || messageLoading.value) {
    return
  }
  refreshing = true
  let list: AiSessionMessageItem[] | undefined
  try {
    list = await getSessionMessageMyList(sessionId).catch(() => undefined)
  } finally {
    refreshing = false
  }
  // 回读失败，期间切换了会话、离开了页面、开始接收或加载：丢弃，以它们的结果为准
  if (!list || sessionId !== activeSessionId.value || !pageActive || streaming.value || messageLoading.value) {
    return
  }
  backfillUserMessageIds(list)
  const locals = new Map(messageList.value.map(item => [item.id, item]))
  const added: AiSessionMessageItem[] = []
  const ordered: AiSessionMessageItem[] = [] // 按数据库顺序（正序）的全部消息，沿用本地的响应式对象
  list.forEach((saved) => {
    const local = locals.get(saved.id)
    if (!local) {
      const item = reactive<AiSessionMessageItem>(saved)
      added.push(item)
      ordered.push(item)
      return
    }
    ordered.push(local)
    // 已中断接收、仍在生成的：保留已收到的内容与中断标记
    if (saved.status === AiSessionMessageStatusEnum.GENERATING && local.interrupted
      && local.status === AiSessionMessageStatusEnum.GENERATING) {
      return
    }
    // 失败提示只在 SSE 中给出、不落库：保留本地的
    const errorMessage = saved.status === AiSessionMessageStatusEnum.FAILED ? local.errorMessage : undefined
    Object.assign(local, keepFinishedSubAgents([saved])[0], { interrupted: false, errorMessage })
  })
  if (added.some(item => isSessionSummaryMessage(item))) {
    // 新的摘要要接在触发它的回复之后，不一定是最新：按数据库顺序重排，最新在前
    pagingRef.value?.resetTotalData(ordered.reverse())
    await nextTick()
  } else if (added.length > 0) {
    // 按时间正序传入，z-paging 会插入到列表最前（底部）
    pagingRef.value?.addChatRecordData(added)
    await nextTick()
  }
  // 有生成中的回复（例如断开期间开始的自动续轮）：续传接收；否则按需跟随
  const generatingMessage = messageList.value.find(item => item.role === AiSessionMessageRoleEnum.ASSISTANT
    && item.status === AiSessionMessageStatusEnum.GENERATING && item.id > 0 && !item.interrupted)
  if (generatingMessage) {
    resumeMessage(generatingMessage).catch(() => {})
    return
  }
  syncFollow()
}

// ==================== 初始化 ====================

let initialized = false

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

/** 返回本页：恢复断线后中断的接收；否则按需重新跟随 */
onShow(() => {
  if (!initialized) {
    return
  }
  if (activeSessionId.value && !streaming.value && !messageLoading.value && hasInterruptedMessage()) {
    selectSession(activeSessionId.value)
    return
  }
  syncFollow()
})

/** 离开页面：只断开接收，不终止生成 */
onUnload(() => {
  pageActive = false
  stopStream()
  if (workspaceRefreshTimer) {
    clearTimeout(workspaceRefreshTimer)
  }
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center">
          <view class="h-56rpx w-56rpx flex items-center justify-center" @click.stop="handleBack">
            <wd-icon name="left" size="40rpx" color="#333" />
          </view>
          <view class="h-56rpx w-56rpx flex items-center justify-center" @click.stop="sessionListVisible = true">
            <wd-icon name="menu-unfold" size="38rpx" color="#333" />
          </view>
          <view class="h-56rpx w-56rpx flex items-center justify-center" @click.stop="menuVisible = true">
            <wd-icon name="more" size="38rpx" color="#333" />
          </view>
        </view>
      </template>
      <template #title>
        <!-- 新会话：直接选 Agent；发出首条消息、会话入库后不再提供切换入口 -->
        <view
          v-if="!activeSessionId && agentList.length > 0"
          class="mx-auto max-w-280rpx flex items-center justify-center gap-8rpx"
          @click="openAgentPicker"
        >
          <AgentAvatar :avatar="activeAgent?.avatar" size="40rpx" />
          <text class="truncate text-30rpx text-[#333] font-semibold">{{ activeAgent?.name || '选择 Agent' }}</text>
          <wd-icon name="arrow-down" size="24rpx" color="#999" />
        </view>
        <!-- 历史会话：会话标题、原绑定的 Agent 名称 -->
        <view v-else class="mx-auto max-w-280rpx flex flex-col items-center leading-tight">
          <text class="max-w-full truncate text-30rpx text-[#333] font-semibold">{{ activeSession?.title || 'Agent 会话' }}</text>
          <text v-if="activeSession && (activeSession.agentName || activeAgent)" class="max-w-full truncate text-22rpx text-[#999]">
            {{ activeSession.agentName || activeAgent?.name }}
          </text>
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
            :tool-confirmable="canConfirmTool(item)"
            :tool-confirm-expired="isToolConfirmExpired(item)"
            :confirming-part-id="confirmingTool?.messageId === item.id ? confirmingTool.partId : undefined"
            :answering="answeringMessageId === item.id"
            :compacting="compactingMessageId === item.id"
            @copy="handleCopy"
            @regenerate="handleRegenerate"
            @edit-resend="handleEditResend"
            @toggle-source="handleSourceToggle"
            @confirm-tool="handleToolConfirm"
            @answer="handleAnswer"
          />
        </view>
      </view>

      <!-- 空状态：没有可用的 Agent，或新会话的欢迎区 -->
      <template #empty>
        <view v-if="!agentLoading && agentList.length === 0" class="px-48rpx py-120rpx text-center text-26rpx text-[#999] leading-42rpx">
          暂无可用的 Agent，请先在「Agent 配置」中创建，或到市场挑选
        </view>
        <view v-else-if="activeAgent && !activeSessionId" class="box-border w-[100vw] flex flex-col items-center break-words px-40rpx py-80rpx text-center">
          <AgentAvatar :avatar="activeAgent.avatar" size="112rpx" />
          <view class="mt-24rpx max-w-full truncate text-40rpx text-[#333] font-semibold">
            {{ activeAgent.name }}
          </view>
          <view class="mt-16rpx max-w-full whitespace-pre-wrap text-27rpx text-[#999] leading-44rpx">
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
          :web-search-enabled="!activeAgentRemote && activeAgent?.webSearchEnabled"
          :reasoning-levels="activeAgentRemote ? [] : reasoningLevels"
          :remote="activeAgentRemote"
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

    <!-- 子 Agent 会话：只读查看 -->
    <SubAgentPopup ref="subAgentRef" :version="subAgentVersion" />

    <!-- 工作空间：会话在沙箱里的工作目录 -->
    <WorkspacePopup ref="workspaceRef" v-model="workspaceVisible" :session-id="activeSessionId" />

    <!-- 我的记忆 -->
    <MemoryPopup ref="memoryRef" :agent-id="activeAgentId" />

    <!-- 左上角菜单：新会话、工作空间、我的记忆、置顶、删除 -->
    <wd-action-sheet v-model="menuVisible" :actions="menuActions" @select="handleMenuSelect" />
    <!-- 会话列表项操作 -->
    <wd-action-sheet v-model="sessionActionVisible" :actions="sessionActions" @select="handleSessionAction" />
  </view>
</template>
