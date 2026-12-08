import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 知识库分段 */
export interface KnowledgeSegment {
  id?: number // 分段编号
  documentId?: number // 文档编号
  knowledgeId?: number // 知识库编号
  vectorId?: string // 向量编号
  content?: string // 内容
  contentLength?: number // 内容长度
  tokens?: number // Token 数
  retrievalCount?: number // 召回次数
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: number // 创建时间
}

/** 查询知识库分段分页 */
export function getKnowledgeSegmentPage(params: PageParam) {
  return http.get<PageResult<KnowledgeSegment>>('/ai1/knowledge/segment/page', params)
}

/** 查询知识库分段详情 */
export function getKnowledgeSegment(id: number) {
  return http.get<KnowledgeSegment>(`/ai1/knowledge/segment/get?id=${id}`)
}

/** 删除知识库分段 */
export function deleteKnowledgeSegment(id: number) {
  return http.delete<boolean>(`/ai1/knowledge/segment/delete?id=${id}`)
}

/** 新增知识库分段 */
export function createKnowledgeSegment(data: KnowledgeSegment) {
  return http.post<number>('/ai1/knowledge/segment/create', data)
}

/** 修改知识库分段 */
export function updateKnowledgeSegment(data: KnowledgeSegment) {
  return http.put<boolean>('/ai1/knowledge/segment/update', data)
}

/** 修改知识库分段状态 */
export function updateKnowledgeSegmentStatus(data: any) {
  return http.put<boolean>('/ai1/knowledge/segment/update-status', data)
}

/** 切片内容 */
export function splitContent(url: string, segmentMaxTokens: number) {
  return http.get<KnowledgeSegment[]>('/ai1/knowledge/segment/split', { url, segmentMaxTokens })
}

/** 获取文档处理列表 */
export function getKnowledgeSegmentProcessList(documentIds: number[]) {
  return http.get<any[]>('/ai1/knowledge/segment/get-process-list', { documentIds: documentIds.join(',') })
}

/** 搜索知识库分段 */
export function searchKnowledgeSegment(params: any) {
  return http.get<any[]>('/ai1/knowledge/segment/search', params)
}
