import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI Agent 信息 */
export interface Agent {
  id?: number // 编号
  code?: string // 内置 Agent 标识，普通 Agent 为空；只读，保存时后端不接收
  name: string // 名称
  description?: string // 描述
  avatar?: string // 头像
  userId?: number // 创建者用户编号，为空表示管理后台创建
  category?: number // 分类，参见字典 ai1_agent_category
  sort?: number // 排序
  publicStatus?: boolean // 是否公开
  providerId: number // 模型供应商编号
  providerName?: string // 模型供应商名称
  modelId: number // 对话模型编号
  modelName?: string // 对话模型名称
  systemPrompt?: string // 系统指令
  temperature?: number // 温度参数
  maxTokens?: number // 单条回复的最大 Token 数量
  welcomeMessage?: string // 欢迎语
  presetQuestions?: string[] // 预设问题
  skillEnabled?: boolean // 是否启用 SKILL
  skillIds?: number[] // SKILL 编号集合
  mcpEnabled?: boolean // 是否启用 MCP
  mcpIds?: number[] // MCP 编号集合
  knowledgeEnabled?: boolean // 是否启用知识库
  knowledgeBaseIds?: number[] // 知识库编号集合
  webSearchEnabled?: boolean // 是否启用联网搜索
  memoryEnabled?: boolean // 是否开启长期记忆
  status?: number // 状态
  createTime?: string // 创建时间
  updateTime?: string // 更新时间
}

/** AI Agent 草稿 */
export interface AgentDraft {
  name: string // 名称
  description: string // 描述
  welcomeMessage: string // 欢迎语
  presetQuestions: string[] // 预设问题
  systemPrompt: string // 系统指令
}

/** 查询我的 Agent 分页 */
export function getAgentMyPage(params: PageParam) {
  return http.get<PageResult<Agent>>('/ai1/agent/my-page', params)
}

/** 查询我的 Agent 详情 */
export function getAgentMy(id: number) {
  return http.get<Agent>(`/ai1/agent/get-my?id=${id}`)
}

/** 新增我的 Agent */
export function createAgentMy(data: Agent) {
  return http.post<number>('/ai1/agent/create-my', data)
}

/** 修改我的 Agent */
export function updateAgentMy(data: Agent) {
  return http.put<boolean>('/ai1/agent/update-my', data)
}

/** 删除我的 Agent */
export function deleteAgentMy(id: number) {
  return http.delete<boolean>(`/ai1/agent/delete-my?id=${id}`)
}

/** 根据描述生成 Agent 草稿：整份一次返回，只用于填充未保存的表单，不落库 */
export function generateAgentDraft(data: { description: string, modelId?: number }) {
  return http.post<AgentDraft>('/ai1/agent/generate-draft', data, undefined, undefined, { timeout: 120000 })
}

/** 查询 Agent 市场分页 */
export function getAgentMarketPage(params: PageParam) {
  return http.get<PageResult<Agent>>('/ai1/agent/market-page', params)
}

/** 查询当前用户可用的 Agent 精简列表 */
export function getAgentSimpleList() {
  return http.get<Agent[]>('/ai1/agent/simple-list')
}

/** 查询 Agent 分页（控制台） */
export function getAgentPage(params: PageParam) {
  return http.get<PageResult<Agent>>('/ai1/agent/page', params)
}

/** 查询 Agent 精简列表（控制台）：同租户全部 Agent，含编号、名称、头像；status 为空时不过滤 */
export function getAgentAdminSimpleList(status?: number) {
  return http.get<Pick<Agent, 'id' | 'name' | 'avatar'>[]>('/ai1/agent/admin-simple-list', { status })
}

/** 修改 Agent 状态 */
export function updateAgentStatus(id: number, status: number) {
  return http.put<boolean>('/ai1/agent/update-status', { id, status })
}

/** 上架 / 下架市场 */
export function updateAgentPublicStatus(id: number, publicStatus: boolean) {
  return http.put<boolean>('/ai1/agent/update-public-status', undefined, { id, publicStatus })
}
