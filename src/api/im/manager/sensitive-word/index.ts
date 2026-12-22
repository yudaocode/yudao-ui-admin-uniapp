import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 管理后台 - IM 敏感词分页 Request VO */
export interface ImSensitiveWordPageReqVO extends PageParam {
  word?: string // 敏感词，模糊匹配
  status?: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 管理后台 - IM 敏感词新增/修改 Request VO */
export interface ImSensitiveWordSaveReqVO {
  id?: number // 敏感词编号
  word: string // 敏感词
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 管理后台 - IM 敏感词 Response VO */
export interface ImSensitiveWordRespVO {
  id: number // 敏感词编号
  word: string // 敏感词
  status: number // 状态，参见 CommonStatusEnum 枚举
  creator?: string // 创建人
  creatorName?: string // 创建人昵称
  createTime: Date // 创建时间
}

/** 查询敏感词分页 */
export function getManagerSensitiveWordPage(params: ImSensitiveWordPageReqVO) {
  return http.get<PageResult<ImSensitiveWordRespVO>>('/im/manager/sensitive-word/page', params)
}

/** 查询敏感词 */
export function getManagerSensitiveWord(id: number) {
  return http.get<ImSensitiveWordRespVO | null>('/im/manager/sensitive-word/get', { id })
}

/** 新增敏感词 */
export function createManagerSensitiveWord(data: ImSensitiveWordSaveReqVO) {
  return http.post<number>('/im/manager/sensitive-word/create', data)
}

/** 更新敏感词 */
export function updateManagerSensitiveWord(data: ImSensitiveWordSaveReqVO) {
  return http.put<boolean>('/im/manager/sensitive-word/update', data)
}

/** 删除敏感词 */
export function deleteManagerSensitiveWord(id: number) {
  return http.delete<boolean>('/im/manager/sensitive-word/delete', undefined, { id })
}

/** 批量删除敏感词 */
export function deleteManagerSensitiveWordList(ids: number[]) {
  return http.delete<boolean>('/im/manager/sensitive-word/delete-list', undefined, { ids: ids.join(',') })
}
