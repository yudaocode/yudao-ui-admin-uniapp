import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 租户分页 Request VO */
export interface TenantPageReqVO extends PageParam {
  name?: string // 租户名
  contactName?: string // 联系人
  contactMobile?: string // 联系手机
  status?: number // 租户状态，参见 CommonStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 租户创建/修改 Request VO */
export interface TenantSaveReqVO {
  id?: number // 租户编号
  name: string // 租户名
  contactName: string // 联系人
  contactMobile?: string // 联系手机
  status: number // 租户状态，参见 CommonStatusEnum 枚举
  websites?: string[] // 绑定域名数组
  packageId: number // 租户套餐编号
  expireTime: string | number | Date // 过期时间
  accountCount: number // 账号数量
  username?: string // 用户账号，仅新增时需要
  password?: string // 密码，仅新增时需要
}

/** 租户 Response VO */
export interface TenantRespVO {
  id: number // 租户编号
  name: string // 租户名
  contactName: string // 联系人
  contactMobile?: string // 联系手机
  status: number // 租户状态，参见 CommonStatusEnum 枚举
  websites?: string[] // 绑定域名数组
  packageId: number // 租户套餐编号
  expireTime: string | number | Date // 过期时间
  accountCount: number // 账号数量
  createTime: Date // 创建时间
}

/** 获取租户分页列表 */
export function getTenantPage(params: TenantPageReqVO) {
  return http.get<PageResult<TenantRespVO>>('/system/tenant/page', params)
}

/** 获取租户精简信息列表 */
export function getSimpleTenantList() {
  return http.get<Pick<TenantRespVO, 'id' | 'name'>[]>('/system/tenant/simple-list')
}

/** 获取租户详情 */
export function getTenant(id: number) {
  return http.get<TenantRespVO>(`/system/tenant/get?id=${id}`)
}

/** 创建租户 */
export function createTenant(data: TenantSaveReqVO) {
  return http.post<number>('/system/tenant/create', data)
}

/** 更新租户 */
export function updateTenant(data: TenantSaveReqVO) {
  return http.put<boolean>('/system/tenant/update', data)
}

/** 删除租户 */
export function deleteTenant(id: number) {
  return http.delete<boolean>(`/system/tenant/delete?id=${id}`)
}
