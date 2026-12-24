import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** ERP 结算账户分页 Request VO */
export interface ErpAccountPageReqVO extends PageParam {
  no?: string // 账户编码
  name?: string // 账户名称
  remark?: string // 备注
}

/** ERP 结算账户新增/修改 Request VO */
export interface ErpAccountSaveReqVO {
  id?: number // 结算账户编号
  name: string // 账户名称
  no?: string // 账户编码
  remark?: string // 备注
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
}

/** ERP 结算账户 Response VO */
export interface ErpAccountRespVO {
  id: number // 结算账户编号
  name: string // 账户名称
  no?: string // 账户编码
  remark?: string // 备注
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  sort: number // 排序
  defaultStatus?: boolean // 是否默认
  createTime: Date // 创建时间
}

/** 查询结算账户分页 */
export function getAccountPage(params: ErpAccountPageReqVO) {
  return http.get<PageResult<ErpAccountRespVO>>('/erp/account/page', params)
}

/** 查询结算账户精简列表 */
export function getSimpleAccountList(status?: number) {
  return http.get<ErpAccountRespVO[]>('/erp/account/simple-list', { status })
}

/** 查询结算账户 */
export function getAccount(id: number) {
  return http.get<ErpAccountRespVO | null>(`/erp/account/get?id=${id}`)
}

/** 新增结算账户 */
export function createAccount(data: ErpAccountSaveReqVO) {
  return http.post<number>('/erp/account/create', data)
}

/** 更新结算账户 */
export function updateAccount(data: ErpAccountSaveReqVO) {
  return http.put<boolean>('/erp/account/update', data)
}

/** 更新结算账户默认状态 */
export function updateAccountDefaultStatus(id: number, defaultStatus: boolean) {
  return http.put<boolean>('/erp/account/update-default-status', undefined, { id, defaultStatus })
}

/** 删除结算账户 */
export function deleteAccount(id: number) {
  return http.delete<boolean>(`/erp/account/delete?id=${id}`)
}
