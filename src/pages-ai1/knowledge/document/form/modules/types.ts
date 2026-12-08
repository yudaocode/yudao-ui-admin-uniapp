import type { AiKnowledgeDocumentCreateListReqVO, AiKnowledgeDocumentCreateListRespVO } from '@/api/ai1/knowledge/document'

type CreateListDocument = AiKnowledgeDocumentCreateListReqVO['list'][number] // 批量创建的单个文档

/** 导入列表中的文件：带前端预览用的分段 */
export interface DocumentImportFile extends CreateListDocument {
  id?: number // 文档编号（修改场景）
  chunks?: Array<{
    content?: string
    contentLength?: number
    tokens?: number
  }> // 分段预览
}

/** 文档导入表单 */
export interface DocumentImportForm {
  knowledgeId?: number // 知识库编号
  id?: number // 修改的文档编号
  chunkStrategy: number // 分段方式
  chunkMaxTokens?: number // 分段最大 token 数
  chunkOverlapTokens?: number // 分段重叠 token 数，留空按切分器默认值
  delimiter?: string // 分隔符
  chunkRegex?: string // 分段正则
  chunkModelId?: number // 智能分段模型
  documentIds: number[] // 提交后实际导入的文档编号
  importItems: AiKnowledgeDocumentCreateListRespVO['items'] // 提交后每个文件的导入结果
  list: DocumentImportFile[] // 导入的文件列表
}
