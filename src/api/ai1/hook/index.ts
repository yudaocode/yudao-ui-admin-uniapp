import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** AI Hook 分页 Request VO */
export interface AiHookPageReqVO extends PageParam {
  name?: string // Hook 名称，模糊匹配
  type?: number // 脚本类型，参见 AiScriptTypeEnum 枚举
  status?: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI Hook 新增/修改 Request VO：只有自定义 Hook 可以新增、修改 */
export interface AiHookSaveReqVO {
  id?: number // 编号
  name: string // Hook 名称
  type?: number // 脚本类型，参见 AiScriptTypeEnum 枚举，只支持 BEAN、GROOVY
  description?: string // 说明
  scriptCode?: string // 自定义 Hook 的 Groovy 脚本
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** AI Hook Response VO */
export interface AiHookRespVO {
  id: number // 编号
  name: string // Hook 名称
  type: number // 脚本类型，参见 AiScriptTypeEnum 枚举，只支持 BEAN、GROOVY
  description?: string // 说明
  className?: string // 内置 Hook 的类全名
  scriptCode?: string // 自定义 Hook 的 Groovy 脚本；分页、精简列表不返回
  status: number // 状态，参见 CommonStatusEnum 枚举
  agentCount?: number // 选用它的 Agent 数量；只有分页返回
  createTime: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 查询 Hook 分页 */
export function getHookPage(params: AiHookPageReqVO) {
  return http.get<PageResult<AiHookRespVO>>('/ai1/hook/page', params)
}

/** 查询 Hook */
export function getHook(id: number) {
  return http.get<AiHookRespVO>(`/ai1/hook/get?id=${id}`)
}

/** 查询已开启的 Hook 精简列表：Agent 表单使用，不含脚本代码 */
export function getSimpleHookList() {
  return http.get<AiHookRespVO[]>('/ai1/hook/simple-list')
}

/** 新增自定义 Hook */
export function createHook(data: AiHookSaveReqVO) {
  return http.post<number>('/ai1/hook/create', data)
}

/** 更新自定义 Hook */
export function updateHook(data: AiHookSaveReqVO) {
  return http.put<boolean>('/ai1/hook/update', data)
}

/** 更新 Hook 状态 */
export function updateHookStatus(id: number, status: number) {
  return http.put<boolean>('/ai1/hook/update-status', undefined, { id, status })
}

/** 删除自定义 Hook */
export function deleteHook(id: number) {
  return http.delete<boolean>(`/ai1/hook/delete?id=${id}`)
}
