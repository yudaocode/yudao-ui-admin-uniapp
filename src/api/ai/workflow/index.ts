import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 工作流分页 Request VO */
export interface AiWorkflowPageReqVO extends PageParam {
  name?: string // 名称
  code?: string // 标识
  status?: number // 状态，参见 CommonStatusEnum 枚举
  published?: boolean // 是否已发布
  publicStatus?: boolean // 是否公开到工作流广场
  createTime?: string[] // 创建时间
}

/** AI 工作流新增/修改 Request VO */
export interface AiWorkflowSaveReqVO {
  id?: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark?: string // 备注
  graph: string // 工作流模型
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI 工作流 graph 中引用资源的名称，画布显示用：键为资源编号，值为名称 */
export interface AiWorkflowResourceNames {
  models?: Record<string, string> // 模型
  agents?: Record<string, string> // Agent
  knowledges?: Record<string, string> // 知识库
  mcps?: Record<string, string> // MCP 服务
  tools?: Record<string, string> // 工具
  channels?: Record<string, string> // 消息渠道
}

/** AI 工作流 Response VO：graph 引用资源的名称只在查询单个工作流时返回，键为资源编号 */
export interface AiWorkflowRespVO {
  id: number // 编号
  code: string // 工作流标识
  name: string // 工作流名称
  remark: string // 备注
  status: number // 状态，参见 CommonStatusEnum 枚举
  graph?: string // 工作流模型 JSON：所有者、管理员读到草稿，其他用户读到线上版本；分页不返回
  version?: number | null // 线上版本号；为空表示还没有发布
  userId?: number // 所属用户编号
  userNickname?: string // 所属用户昵称
  publicStatus: boolean // 是否公开到工作流广场
  nodeCount?: number // 节点数量
  edgeCount?: number // 连线数量
  draftChanged?: boolean // 草稿是否有未发布的修改；只在查询单个工作流、并且是所有者或管理员时返回
  models?: Record<string, string> // 模型名称
  agents?: Record<string, string> // Agent 名称
  knowledges?: Record<string, string> // 知识库名称
  mcps?: Record<string, string> // MCP 服务名称
  tools?: Record<string, string> // 工具名称
  channels?: Record<string, string> // 消息渠道名称
  createTime: Date // 创建时间
  updateTime: Date // 更新时间
}

/** AI 工作流发布 Request VO */
export interface AiWorkflowPublishReqVO {
  id: number // 工作流编号
  remark: string // 发布说明
}

/** AI 工作流校验 Request VO */
export interface AiWorkflowValidateReqVO {
  graph: string // 工作流模型（Vue Flow 图的 JSON 字符串，可未保存）
}

/** AI 工作流图校验错误 */
export interface AiWorkflowGraphError {
  nodeId?: string // 出错的节点编号；与整图相关时为空
  edgeId?: string // 出错的边编号；不是边的错误时为空
  field?: string // 出错的字段：节点的 id、type、data.config 内的配置路径，或边的 source、target
  message: string // 错误信息
}

/** AI 工作流校验 Response VO */
export interface AiWorkflowValidateRespVO {
  valid: boolean // 是否通过
  errors: AiWorkflowGraphError[] // 错误列表，通过时为空数组
}

/** AI 工作流版本 Response VO：含快照 graph 引用资源的名称，键为资源编号 */
export interface AiWorkflowVersionRespVO {
  id: number // 编号
  workflowId: number // 工作流编号
  version: number // 版本号
  graph: string // 工作流模型 JSON：发布时的快照
  models?: Record<string, string> // 模型名称
  agents?: Record<string, string> // Agent 名称
  knowledges?: Record<string, string> // 知识库名称
  mcps?: Record<string, string> // MCP 服务名称
  tools?: Record<string, string> // 工具名称
  channels?: Record<string, string> // 消息渠道名称
  remark?: string // 发布说明
  creator?: string // 发布人编号
  creatorNickname?: string // 发布人昵称
  createTime: Date // 发布时间
}

/** 查询【我的】AI 工作流分页 */
export function getWorkflowMyPage(params: AiWorkflowPageReqVO) {
  return http.get<PageResult<AiWorkflowRespVO>>('/ai/workflow/my-page', params)
}

/** 查询 AI 工作流广场分页：已公开、启用并且已发布 */
export function getWorkflowMarketPage(params: AiWorkflowPageReqVO) {
  return http.get<PageResult<AiWorkflowRespVO>>('/ai/workflow/market-page', params)
}

/** 查询 AI 工作流分页 */
export function getWorkflowPage(params: AiWorkflowPageReqVO) {
  return http.get<PageResult<AiWorkflowRespVO>>('/ai/workflow/page', params)
}

/** 查询可用 AI 工作流精简列表：启用、已发布，且已公开或属于自己 */
export function getSimpleWorkflowList() {
  return http.get<AiWorkflowRespVO[]>('/ai/workflow/simple-list')
}

/** 查询 AI 工作流；copy 为 true 时读取复制的来源：自己的返回草稿，他人已公开的返回线上版本的图 */
export function getWorkflow(id: number, copy?: boolean) {
  return http.get<AiWorkflowRespVO>('/ai/workflow/get', { id, copy })
}

/** 查询 AI 工作流线上版本的图（JSON 字符串）；还没有发布时为空 */
export function getWorkflowVersionGraph(id: number) {
  return http.get<string | null>(`/ai/workflow/get-version-graph?id=${id}`)
}

/** 新增 AI 工作流 */
export function createWorkflow(data: AiWorkflowSaveReqVO) {
  return http.post<number>('/ai/workflow/create', data)
}

/** 更新 AI 工作流 */
export function updateWorkflow(data: AiWorkflowSaveReqVO) {
  return http.put<boolean>('/ai/workflow/update', data)
}

/** 删除 AI 工作流 */
export function deleteWorkflow(id: number) {
  return http.delete<boolean>(`/ai/workflow/delete?id=${id}`)
}

/** 发布 AI 工作流：完整校验草稿后保存为新版本，返回新的版本号 */
export function publishWorkflow(data: AiWorkflowPublishReqVO) {
  return http.post<number>('/ai/workflow/publish', data)
}

/** 更新 AI 工作流公开状态：公开到广场、取消公开；管理员可以强制下架 */
export function updateWorkflowPublicStatus(id: number, publicStatus: boolean) {
  return http.put<boolean>('/ai/workflow/update-public-status', undefined, { id, publicStatus })
}

/** 校验 AI 工作流的图（可未保存） */
export function validateWorkflow(data: AiWorkflowValidateReqVO) {
  return http.post<AiWorkflowValidateRespVO>('/ai/workflow/validate', data)
}

/** 查询 AI 工作流版本列表：按版本号倒序，含发布时的图快照 */
export function getWorkflowVersionList(workflowId: number) {
  return http.get<AiWorkflowVersionRespVO[]>(`/ai/workflow/version/list?workflowId=${workflowId}`)
}

/** 把 AI 工作流版本恢复为草稿：线上版本不变 */
export function restoreWorkflowVersion(id: number) {
  return http.put<boolean>(`/ai/workflow/version/restore?id=${id}`)
}
