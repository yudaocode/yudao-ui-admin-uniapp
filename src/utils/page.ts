import type { PageResult } from '@/http/types'

const DEFAULT_PAGE_SIZE = 200 // 等于后端 PageParam 的上限，调用方不要传更大的值

/** 自动翻页加载完整列表 */
export async function getAllPageItems<T>(
  requestPage: (pageNo: number, pageSize: number) => Promise<PageResult<T>>,
  pageSize = DEFAULT_PAGE_SIZE,
) {
  const result: T[] = []
  let pageNo = 1
  let total = 0
  do {
    const page = await requestPage(pageNo, pageSize)
    result.push(...page.list)
    total = page.total
    if (page.list.length === 0) {
      break
    }
    pageNo++
  } while (result.length < total)
  return result
}
