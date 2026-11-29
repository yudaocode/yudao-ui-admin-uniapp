import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 知识库文档 */
export interface KnowledgeDocument {
  id: number // 编号
  knowledgeId: number // 知识库编号
  name: string // 文档名称
  url?: string // 文件地址
  source?: number // 来源：10 上传；20 远程链接
  fileType?: string // 文件类型
  fileSize?: number // 文件大小，单位字节
  pageCount?: number // 页数
  elementCount?: number // 结构元素数
  tableCount?: number // 表格数
  contentLength?: number // 字符数
  tokens?: number // token 数
  chunkStrategy?: number // 分段方式：1 AUTO；2 DELIMITER；3 REGEX；4 SMART
  chunkMaxTokens?: number // 分段最大 token 数
  chunkOverlapTokens?: number // 分段重叠 token 数
  delimiter?: string // 分隔符
  chunkRegex?: string // 分段正则
  chunkModelId?: number // 智能分段模型编号
  chunkCount?: number // 分段数
  imageCount?: number // 图片数
  retrievalCount?: number // 召回次数
  processStatus?: number // 处理状态：0 待处理；1 解析中；2 处理中；3 处理完成；4 处理失败
  processDuration?: number // 处理耗时，单位毫秒
  processErrorMessage?: string // 失败原因
  createTime?: string // 创建时间
}

/** AI 知识库文档处理进度 */
export interface KnowledgeDocumentProcess {
  id: number // 编号
  processStatus: number // 处理状态
  processErrorMessage?: string // 失败原因
  processDuration?: number // 处理耗时
  chunkCount?: number // 分段数
  imageCount?: number // 图片数
}

/** AI 知识库文档分段规则 */
export interface KnowledgeDocumentChunkRule {
  chunkStrategy?: number // 分段方式
  chunkMaxTokens?: number // 分段最大 token 数
  chunkOverlapTokens?: number // 分段重叠 token 数
  delimiter?: string // 分隔符
  chunkRegex?: string // 分段正则
  chunkModelId?: number // 智能分段模型编号
}

/** AI 知识库文档预览 */
export interface KnowledgeDocumentPreview {
  id: number // 编号
  name: string // 文档名称
  url?: string // 文件地址
  fileType?: string // 文件类型
  type: string // 预览类型
  content?: string // ORIGINAL：解析后的纯文本
  mdContent?: string // MARKDOWN
  mdSource?: string // MARKDOWN 来源：DOCLING Docling 产出；ORIGINAL Markdown 源文件原文
  mdEmptyReason?: string // MARKDOWN 为空的原因
  summary?: {
    pageCount?: number
    elementCount?: number
    tableCount?: number
    imageCount?: number
    chunkCount?: number
    contentLength?: number
    tokens?: number
    parseSnapshot?: Record<string, any>
    engineMetadata?: Record<string, any>
    splitter?: string
  } // SUMMARY
}

/** AI 知识库文档图片 */
export interface KnowledgeDocumentImage {
  id: number // 编号
  documentId?: number // 文档编号
  chunkId?: number // 关联分段编号
  url: string // 原图地址
  pageNo?: number // 来源页码
  sort?: number // 页内顺序
  figureNo?: string // 图号
  figureTitle?: string // 图题
  sectionTitle?: string // 所属章节
  caption?: string // 图注
  ocrText?: string // OCR 文本
}

/** 导入预览处理结果：0 导入；1 拒绝（整批不能提交）；2 跳过；3 覆盖旧文档；4 不导入 */
export interface KnowledgeDocumentImportPreviewItem {
  name: string // 文件名称
  url: string // 文件地址
  result: number // 处理结果
  duplicated?: boolean // 是否重复
  duplicateType?: number // 1 按文件名重复；2 按内容重复；3 文件名和内容均重复；4 与本批其他文件重复
  matchedDocumentId?: number // 命中的旧文档编号
  matchedDocumentName?: string // 命中的旧文档名称
  parseError?: string // 解析错误
  dedupStrategy?: number // 本次预览实际使用的去重策略，提交时作为 expectedDedupStrategy 带回
  dedupAction?: number // 本次预览实际使用的冲突动作，提交时作为 expectedDedupAction 带回
  message: string // 说明
}

/** 批量导入的单个文件结果；changed 为 true 表示与导入预览时的预期不一致，该文件未导入 */
export interface KnowledgeDocumentCreateListItem {
  name: string // 文件名称
  result: number // 处理结果
  documentId?: number // 文档编号
  message: string // 说明
  changed?: boolean // 是否与预览预期不一致
}

/** 批量导入结果 */
export interface KnowledgeDocumentCreateListResp {
  ids: number[] // 导入的文档编号
  items: KnowledgeDocumentCreateListItem[] // 每个文件的结果
}

/** 导入文件 */
export interface KnowledgeDocumentImportFile {
  name: string // 文件名称
  url: string // 文件地址
  source?: number // 来源：10 上传；20 远程链接
  fileSize?: number // 原文件字节数
}

/** 批量导入请求：带上导入预览的预期（expectedXxx）时，提交会核对 */
export interface KnowledgeDocumentCreateListReq extends KnowledgeDocumentChunkRule {
  knowledgeId: number // 知识库编号
  expectedDedupStrategy?: number // 预览时的去重策略
  expectedDedupAction?: number // 预览时的冲突动作
  list: Array<KnowledgeDocumentImportFile & {
    expectedResult?: number // 预览时的处理结果
    expectedMatchedDocumentId?: number // 预览时命中的旧文档编号
  }>
}

/** 查询知识库文档分页 */
export function getKnowledgeDocumentPage(params: PageParam) {
  return http.get<PageResult<KnowledgeDocument>>('/ai1/knowledge/document/page', params)
}

/** 查询知识库文档详情 */
export function getKnowledgeDocument(id: number) {
  return http.get<KnowledgeDocument>(`/ai1/knowledge/document/get?id=${id}`)
}

/** 轮询文档处理进度 */
export function getKnowledgeDocumentProcessList(ids: number[]) {
  return http.get<KnowledgeDocumentProcess[]>('/ai1/knowledge/document/get-process-list', { ids: ids.join(',') })
}

/** 文档预览：类型参见 AiKnowledgeDocumentPreviewTypeEnum */
export function previewKnowledgeDocument(id: number, type: string) {
  return http.get<KnowledgeDocumentPreview>('/ai1/knowledge/document/preview', { id, type })
}

/** 导入预览：按库的去重配置逐个文件判定 */
export function previewKnowledgeDocumentImport(data: {
  knowledgeId: number
  list: KnowledgeDocumentImportFile[]
}) {
  return http.post<KnowledgeDocumentImportPreviewItem[]>('/ai1/knowledge/document/import-preview', data)
}

/** 新增知识库文档（多个，本地文件或远程链接） */
export function createKnowledgeDocumentList(data: KnowledgeDocumentCreateListReq) {
  return http.post<KnowledgeDocumentCreateListResp>('/ai1/knowledge/document/create-list', data)
}

/** 修改文档名称与分段规则（不会自动重切） */
export function updateKnowledgeDocument(data: KnowledgeDocumentChunkRule & { id: number, name?: string }) {
  return http.put<boolean>('/ai1/knowledge/document/update', data)
}

/** 重新分段：沿用已解析正文，按当前分段规则重切；智能分段会重新调用模型 */
export function rechunkKnowledgeDocument(id: number) {
  return http.post<boolean>(`/ai1/knowledge/document/rechunk?id=${id}`)
}

/** 重新处理（重新解析 + 重切），支持批量 */
export function reprocessKnowledgeDocumentList(ids: number[]) {
  return http.post<boolean>('/ai1/knowledge/document/reprocess', undefined, { ids: ids.join(',') })
}

/** 删除知识库文档 */
export function deleteKnowledgeDocument(id: number) {
  return http.delete<boolean>(`/ai1/knowledge/document/delete?id=${id}`)
}

/** 批量删除知识库文档 */
export function deleteKnowledgeDocumentList(ids: number[]) {
  return http.delete<boolean>('/ai1/knowledge/document/delete-list', undefined, { ids: ids.join(',') })
}

/** 查询文档的图片列表 */
export function getKnowledgeDocumentImageList(documentId: number) {
  return http.get<KnowledgeDocumentImage[]>('/ai1/knowledge/document-image/list', { documentId })
}
