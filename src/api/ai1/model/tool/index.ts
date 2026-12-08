import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI 工具 */
export interface Tool {
  id?: number // 工具编号
  name?: string // 工具名称
  description?: string // 工具描述
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string // 创建时间
}

/** 查询工具分页 */
export function getToolPage(params: PageParam) {
  return http.get<PageResult<Tool>>('/ai1/tool/page', params)
}

/** 查询工具详情 */
export function getTool(id: number) {
  return http.get<Tool>(`/ai1/tool/get?id=${id}`)
}

/** 新增工具 */
export function createTool(data: Tool) {
  return http.post<number>('/ai1/tool/create', data)
}

/** 修改工具 */
export function updateTool(data: Tool) {
  return http.put<boolean>('/ai1/tool/update', data)
}

/** 删除工具 */
export function deleteTool(id: number) {
  return http.delete<boolean>(`/ai1/tool/delete?id=${id}`)
}

/** 获取工具简单列表 */
export function getToolSimpleList() {
  return http.get<Tool[]>('/ai1/tool/simple-list')
}
