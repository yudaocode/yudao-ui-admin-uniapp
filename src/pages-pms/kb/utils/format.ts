import { formatFileSize } from '@/utils/download'

/** 格式化知识库文件大小 */
export function formatKnowledgeFileSize(size?: number) {
  if (size === undefined || size === null || size < 0) {
    return ''
  }
  return formatFileSize(size)
}
