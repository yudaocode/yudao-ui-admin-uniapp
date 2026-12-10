import { http } from '@/http/http'

/** FMS 常用摘要新增/修改 Request VO */
export interface FmsDigestSaveReqVO {
  id?: number // 常用摘要编号
  accountSetId: number // 账套编号
  content: string // 摘要内容
}

/** FMS 常用摘要 Response VO */
export interface FmsDigestRespVO {
  id: number // 常用摘要编号
  accountSetId: number // 账套编号
  content: string // 摘要内容
  createTime: number // 创建时间
}

/** 查询常用摘要列表 */
export function getDigestList(accountSetId: number) {
  return http.get<FmsDigestRespVO[]>('/fms/config/digest/list', { accountSetId })
}

/** 查询常用摘要精简列表 */
export function getSimpleDigestList(accountSetId: number) {
  return http.get<FmsDigestRespVO[]>('/fms/config/digest/simple-list', { accountSetId })
}

/** 新增常用摘要 */
export function createDigest(data: FmsDigestSaveReqVO) {
  return http.post<number>('/fms/config/digest/create', data)
}

/** 更新常用摘要 */
export function updateDigest(data: FmsDigestSaveReqVO) {
  return http.put<boolean>('/fms/config/digest/update', data)
}

/** 删除常用摘要 */
export function deleteDigest(accountSetId: number, id: number) {
  return http.delete<boolean>('/fms/config/digest/delete', undefined, { accountSetId, id })
}
