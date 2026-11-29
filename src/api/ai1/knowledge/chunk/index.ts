import type { KnowledgeDocumentChunkRule } from '../document'
import type { KnowledgeSearchConfig } from '../knowledge'
import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 知识库分段 */
export interface KnowledgeChunk {
  id: number // 编号
  knowledgeId: number // 知识库编号
  documentId: number // 文档编号
  documentName?: string // 文档名称
  content: string // 分段内容
  contentLength: number // 分段内容长度
  tokens: number // token 数量
  vectorId?: string // 向量库编号
  retrievalCount: number // 召回次数
  status: number // 状态：0 启用；1 禁用
  sort?: number // 序号
  paragraphIndex?: number // 段落序号
  source?: number // 来源：10 TEXT 文档正文；20 IMAGE 图片（图注、OCR）
  createTime: string // 创建时间
}

/** 新增 / 修改分段请求 */
export interface KnowledgeChunkSaveReq {
  id?: number // 编号
  documentId: number // 文档编号
  content: string // 分段内容
}

/** 召回测试：本次参数（searchConfig 全部可空，逐字段回落到库配置） */
export interface KnowledgeChunkSearchReq {
  knowledgeId: number // 知识库编号
  content: string // 测试问题
  searchConfig?: KnowledgeSearchConfig // 本次检索配置
  rerankModelId?: number // 空=用库配置
  retrievalMode?: string // 本次检索模式（只作用于本次请求，不保存）；空=用库配置
}

/** 召回测试：邻近分段 */
export interface KnowledgeChunkNeighbor {
  chunkId: number // 分段编号
  sort?: number // 序号
  content: string // 内容
}

/** 召回测试：图片证据 */
export interface KnowledgeChunkSearchImage {
  id: number // 编号
  url: string // 原图地址
  pageNo?: number // 页码
  caption?: string // 图注
  figureNo?: string // 图号
  figureTitle?: string // 图题
  sectionTitle?: string // 章节
  ocrText?: string // OCR 文本
}

/** 召回测试：命中结果 */
export interface KnowledgeChunkSearchItem {
  chunkId: number // 分段编号
  documentId: number // 文档编号
  documentName?: string // 文档名称
  knowledgeId: number // 知识库编号
  sort?: number // 序号
  paragraphIndex?: number // 段落序号
  source?: number // 10 TEXT；20 IMAGE
  content: string // 内容
  contentLength?: number // 字符数
  tokens?: number // Token 数
  score?: number // 最终排序分
  vectorScore?: number // 向量分
  vectorRank?: number // 向量排名
  keywordScore?: number // 关键词分
  keywordRank?: number // 关键词排名
  fusedScore?: number // 融合分
  rerankScore?: number // 重排分
  route?: string // VECTOR / KEYWORD / BOTH
  neighborBefore?: KnowledgeChunkNeighbor[] // 前置相邻分段
  neighborAfter?: KnowledgeChunkNeighbor[] // 后置相邻分段
  images?: KnowledgeChunkSearchImage[] // 图片证据
}

/** 召回测试：整体响应 */
export interface KnowledgeChunkSearchResp {
  mode: string // 本次实际执行的路由：混合模式单路失败时为成功的那一路
  degraded: boolean // 是否降级
  degradeReasons?: string[] // 降级原因
  effective?: {
    retrievalMode?: string // 请求的检索模式：本次覆盖值或库配置
    searchConfig: KnowledgeSearchConfig
    rerankModelId?: number
  }
  diagnostics?: {
    vectorCount?: number
    keywordCount?: number
    fusedCount?: number
    rerankCount?: number
    costMs?: {
      embeddingAndVector?: number
      keyword?: number
      fusion?: number
      rerank?: number
      neighbor?: number
      total?: number
    }
  }
  list: KnowledgeChunkSearchItem[] // 命中结果
}

/** 召回对比：失败结果 */
export interface KnowledgeChunkSearchFailure {
  failed: true
  code: number
  msg: string
}

/** 分段预览 / 预估请求 */
export type KnowledgeChunkSplitReq = { knowledgeId: number, url: string, fileType?: string } & KnowledgeDocumentChunkRule

/** 查询知识库分段分页 */
export function getKnowledgeChunkPage(params: PageParam) {
  return http.get<PageResult<KnowledgeChunk>>('/ai1/knowledge/chunk/page', params)
}

/** 查询知识库分段详情 */
export function getKnowledgeChunk(id: number) {
  return http.get<KnowledgeChunk>(`/ai1/knowledge/chunk/get?id=${id}`)
}

/** 删除知识库分段 */
export function deleteKnowledgeChunk(id: number) {
  return http.delete<boolean>(`/ai1/knowledge/chunk/delete?id=${id}`)
}

/** 新增知识库分段 */
export function createKnowledgeChunk(data: KnowledgeChunkSaveReq) {
  return http.post<number>('/ai1/knowledge/chunk/create', data)
}

/** 修改知识库分段 */
export function updateKnowledgeChunk(data: KnowledgeChunkSaveReq) {
  return http.put<boolean>('/ai1/knowledge/chunk/update', data)
}

/** 修改知识库分段状态 */
export function updateKnowledgeChunkStatus(data: { id: number, status: number }) {
  return http.put<boolean>('/ai1/knowledge/chunk/update-status', data)
}

/** 导入第二步：分段预览（智能分段会调用模型） */
export function splitContent(data: KnowledgeChunkSplitReq) {
  return http.post<KnowledgeChunk[]>('/ai1/knowledge/chunk/split', data)
}

/** 智能分段预计调用模型次数（只解析，不调用模型；非智能分段为 0） */
export function estimateSplitCalls(data: KnowledgeChunkSplitReq) {
  return http.post<{ estimatedModelCalls: number }>('/ai1/knowledge/chunk/split-estimate', data)
}

/** 召回测试 */
export function searchKnowledgeChunk(data: KnowledgeChunkSearchReq) {
  return http.post<KnowledgeChunkSearchResp>('/ai1/knowledge/chunk/search', data)
}

/** 召回对比：同一问题按指定检索模式检索；业务失败不弹全局提示，返回 { failed, msg } 供页面就地展示 */
export async function searchKnowledgeChunkForCompare(data: KnowledgeChunkSearchReq): Promise<KnowledgeChunkSearchResp | KnowledgeChunkSearchFailure> {
  try {
    return await http.post<KnowledgeChunkSearchResp>('/ai1/knowledge/chunk/search', data, undefined, undefined, { hideErrorToast: true })
  } catch (error: any) {
    // 业务错误（code 非 0，且不是 401）转成失败结果，避免并行请求各自弹出全局错误
    if (error && typeof error.code === 'number' && error.code !== 0 && error.code !== 401) {
      return { failed: true, code: error.code, msg: error.msg || '检索失败' }
    }
    throw error
  }
}
