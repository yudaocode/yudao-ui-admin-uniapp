import type { AiModelReasoningConfig } from '@/api/ai/model/model'
import type { SessionMessage, SessionMessageChunk, SessionMessageWebPage } from '@/api/ai/session/message'
import { AI_REASONING_LEVEL_LABELS, AiSessionMessagePartTypeEnum } from '@/utils/constants'

/** 来源类型：网页、知识引用 */
export type SessionSourceType = 'web' | 'knowledge'

/** AI 会话页的消息：在接口返回的消息上，补充页面接收流时的临时状态 */
export interface AiSessionMessageItem extends SessionMessage {
  errorMessage?: string // 错误提示：来自 SSE 的 error 事件，不落库
  interrupted?: boolean // 是否已中断接收：切换会话、断线时标记，服务端可能仍在生成
}

/** 获得思考档位的展示名 */
export function getReasoningLevelLabel(level?: string) {
  if (!level) {
    return ''
  }
  // 只认自有属性，避免 constructor、__proto__ 等档位值读到 Object 原型上的属性
  return Object.prototype.hasOwnProperty.call(AI_REASONING_LEVEL_LABELS, level) ? AI_REASONING_LEVEL_LABELS[level] : level
}

/** 获得模型配置的思考档位：按配置顺序，含 off；未配置时为空数组 */
export function getReasoningLevels(config?: AiModelReasoningConfig) {
  return (config?.levels || []).map(item => item.level)
}

/** 获得会话消息的正文：只拼接正文片段，不含思考、工具 */
export function getSessionMessageText(message: Pick<SessionMessage, 'parts'>) {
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

/** 获得会话消息的知识引用文案：全部带知识库编号时按知识库计数，否则按引用条数计数；没有引用时为空 */
export function getSessionKnowledgeLabel(chunks?: SessionMessageChunk[]) {
  const list = chunks || []
  if (list.length === 0) {
    return ''
  }
  if (list.some(chunk => chunk.knowledgeId == null)) {
    return `${list.length} 条知识引用`
  }
  return `${new Set(list.map(chunk => chunk.knowledgeId)).size} 个知识库`
}
