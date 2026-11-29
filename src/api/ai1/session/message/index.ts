import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { sendSsePost } from '@/http/sse'

/** 消息片段的工具调用 */
export interface SessionMessageToolCall {
  name: string // 工具名称
  title?: string // 工具标题
  status: number // 状态：10 执行中；20 成功；30 失败；40 结果未知
  input?: Record<string, any> // 入参
  output?: string // 输出
  error?: string // 错误信息
  startTime?: number // 开始时间
  endTime?: number // 结束时间
}

/** 消息片段 */
export interface SessionMessagePart {
  id: string // 片段编号，如 p1
  type: string // 片段类型，参见 AiSessionMessagePartTypeEnum
  text?: string // 文本内容（text / reasoning）
  toolCall?: SessionMessageToolCall // 工具调用（tool）
}

/** 会话消息附件：非登记文件、签名失败或管理端查看时 url 为空 */
export interface SessionMessageAttachment {
  name: string // 文件名
  url?: string // 临时访问地址
}

/** 知识库引用分块 */
export interface SessionMessageChunk {
  id?: number // 分块编号
  documentId?: number // 文档编号
  documentName?: string // 文档名称
  knowledgeId?: number // 知识库编号
  content?: string // 内容
  [key: string]: any
}

/** 联网搜索结果 */
export interface SessionMessageWebPage {
  name?: string // 标题
  icon?: string // 图标
  title?: string // 标题
  url?: string // 链接
  snippet?: string // 摘要
  summary?: string // 总结
  [key: string]: any
}

/** AI 会话消息信息 */
export interface SessionMessage {
  id: number // 编号
  sessionId: number // 会话编号
  role: string // 角色，参见 AiSessionMessageRoleEnum
  parts: SessionMessagePart[] // 消息片段
  status: number // 状态：0 生成中；1 完成；2 失败；3 已停止
  modelId?: number // 模型编号
  model?: string // 模型标识
  requestId?: string // 请求编号，对应请求日志
  inputTokens?: number // 输入 Token 数
  outputTokens?: number // 输出 Token 数
  totalTokens?: number // 总 Token 数
  attachments?: SessionMessageAttachment[] // 附件：文件名 + 临时访问地址
  chunks?: SessionMessageChunk[] // 知识库引用
  webSearchPages?: SessionMessageWebPage[] // 联网搜索结果
  createTime: string // 创建时间
}

/** AI 会话消息发送请求 */
export interface SessionMessageSendReq {
  sessionId: number // 会话编号
  content: string // 消息内容
  webSearch?: boolean // 是否联网搜索
  attachmentUrls?: string[] // 附件地址
  reasoningLevel?: string // 思考档位
}

/** AI 会话消息 SSE 事件 */
export interface SessionStreamEvent {
  event: string // 事件类型，stream/delta/part/refs/usage/ping/done/error
  data: any // 事件数据（JSON 解析后的结果）
  id?: string // 事件编号，断线后携带它续传
}

/** AI 会话消息 SSE 回调 */
export interface SessionStreamHandlers {
  onEvent: (event: SessionStreamEvent) => void // 收到事件
  onError: (error: any) => void // 请求失败
  onClose: () => void // 连接关闭
}

/** 打开 SSE 连接：登录令牌、租户编号由 sendSsePost 统一携带 */
function openSessionStream(url: string, body: object | undefined, controller: AbortController, handlers: SessionStreamHandlers) {
  return sendSsePost(url, {
    data: body,
    ctrl: controller,
    onMessage: (message) => {
      // data 一律是 JSON 字符串；解析失败时按原文处理
      let data: any = ''
      if (message.data) {
        try {
          data = JSON.parse(message.data)
        } catch {
          data = message.data
        }
      }
      handlers.onEvent({ event: message.event || 'message', data, id: message.id })
    },
    // 校验、权限等错误可能返回 JSON，交给 error 事件展示并结束本次接收
    onJsonError: message => handlers.onEvent({ event: 'error', data: message }),
    onError: handlers.onError,
    onClose: handlers.onClose,
  })
}

const pendingStops = new Map<number, Promise<unknown>>() // 进行中的停止请求，key 为会话编号；停止按会话定位生成中的消息，迟到的请求会停掉同会话的下一条回复

/** 获得【我的】会话消息列表 */
export function getSessionMessageMyList(sessionId: number) {
  return http.get<SessionMessage[]>(`/ai1/session/message/my-list?sessionId=${sessionId}`)
}

/** 获得会话消息列表（管理端） */
export function getSessionMessageList(sessionId: number) {
  return http.get<SessionMessage[]>(`/ai1/session/message/list?sessionId=${sessionId}`)
}

/** 获得会话消息分页（管理端） */
export function getSessionMessagePage(params: { sessionId: number } & PageParam) {
  return http.get<PageResult<SessionMessage>>('/ai1/session/message/page', params)
}

/** 停止【我的】会话中正在生成的消息 */
export async function stopSessionMessageMy(sessionId: number) {
  const promise = http.post<boolean>(`/ai1/session/message/stop-my?sessionId=${sessionId}`)
  // 与同会话之前的停止请求合并等待，结束后才允许发送
  const settled = Promise.all([pendingStops.get(sessionId), promise.catch(() => {})])
  pendingStops.set(sessionId, settled)
  settled.then(() => {
    if (pendingStops.get(sessionId) === settled) {
      pendingStops.delete(sessionId)
    }
  })
  return await promise
}

/** 发送消息（流式） */
export async function sendSessionMessageStream(data: SessionMessageSendReq, controller: AbortController, handlers: SessionStreamHandlers) {
  // 先等同会话的停止请求全部结束（含等待期间新发起的），避免它们停掉这条新回复
  while (pendingStops.has(data.sessionId)) {
    await pendingStops.get(data.sessionId)
  }
  if (controller.signal.aborted) {
    return
  }
  return await openSessionStream('/ai1/session/message/send-stream', data, controller, handlers)
}

/** 续传消息（流式） */
export function resumeSessionMessageStream(messageId: number, lastEventId: string | undefined, controller: AbortController, handlers: SessionStreamHandlers) {
  const query = [
    `messageId=${messageId}`,
    lastEventId ? `lastEventId=${encodeURIComponent(lastEventId)}` : '',
  ].filter(Boolean).join('&')
  return openSessionStream(`/ai1/session/message/resume-stream?${query}`, undefined, controller, handlers)
}
