import type { InjectionKey, Ref } from 'vue'
import type { AiSessionRespVO } from '@/api/ai/session'
import type { AiSessionMessageRespVO, SessionMessageSubAgent, SessionMessageWebPage } from '@/api/ai/session/message'
import type { AiSessionSourceTypeEnum } from '@/utils/constants'
import { AiSessionMessagePartTypeEnum, AiSessionMessageRoleEnum } from '@/utils/constants'

/** 来源类型：网页、知识引用 */
export type SessionSourceType = (typeof AiSessionSourceTypeEnum)[keyof typeof AiSessionSourceTypeEnum]

export const AI_SHOW_TOOL_PROCESS_KEY: InjectionKey<Readonly<Ref<boolean>>> = Symbol('aiShowToolProcess') // 会话页向工具片段注入「是否展示工具调用的入参与结果」（Agent 的 showToolProcess）；没有注入时按展示

/** 根会话页面提供的子会话查看：子 Agent 卡片按它打开只读子会话；没有注入时（例如管理端）不提供查看 */
export const AI_SESSION_SUB_AGENT_KEY: InjectionKey<{
  open: (sessionId: number, title: string) => void // 打开子会话只读详情
}> = Symbol('aiSessionSubAgent')

/** AI 会话页的消息：在接口返回的消息上，补充页面接收流时的临时状态 */
export interface AiSessionMessageItem extends AiSessionMessageRespVO {
  errorMessage?: string // 错误提示：来自 SSE 的 error 事件，不落库
  interrupted?: boolean // 是否已中断接收：切换会话、断线时标记，服务端可能仍在生成
}

let currentManagerSession: AiSessionRespVO | undefined // 会话管理页打开明细时的当前会话快照（管理端无单条 /get 接口）

/** 记录管理端当前查看的会话摘要 */
export function setCurrentManagerSession(session?: AiSessionRespVO) {
  currentManagerSession = session
}

/** 按编号读取管理端当前查看的会话摘要（兼容大 Long 字符串比较） */
export function getCurrentManagerSession(id?: number) {
  return id !== undefined && currentManagerSession && String(currentManagerSession.id) === String(id)
    ? currentManagerSession
    : undefined
}

/** 是否为上下文摘要消息 */
export function isSessionSummaryMessage(message: Pick<AiSessionMessageRespVO, 'role'>) {
  return message.role === AiSessionMessageRoleEnum.SUMMARY
}

/** 获得会话消息中 call_agent 的子会话 */
export function getSessionSubAgents(message: Pick<AiSessionMessageRespVO, 'parts'>) {
  return (message.parts || [])
    .map(part => part.toolCall?.subAgent)
    .filter((subAgent): subAgent is SessionMessageSubAgent => !!subAgent)
}

/** 获得会话消息的正文：只拼接正文片段，不含思考、工具 */
export function getSessionMessageText(message: Pick<AiSessionMessageRespVO, 'parts'>) {
  return (message.parts || [])
    .filter(part => part.type === AiSessionMessagePartTypeEnum.TEXT)
    .map(part => part.text)
    .join('')
}

/** 获得会话消息去重后的网页：按非空链接去重，保留首次出现的；没有链接但有标题或摘要的结果逐条保留 */
export function getSessionWebPages(pages?: SessionMessageWebPage[]) {
  const urls = new Set<string>()
  return (pages || []).filter((page) => {
    const url = (page.url || '').trim()
    if (!url) {
      return !!(page.title || page.name || page.summary || page.snippet)
    }
    if (urls.has(url)) {
      return false
    }
    urls.add(url)
    return true
  })
}
