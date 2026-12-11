import type { DeptSimpleRespVO } from '@/api/system/dept'
import type { UserSimpleRespVO } from '@/api/system/user'
import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 客户限制配置分页 Request VO */
export interface CrmCustomerLimitConfigPageReqVO extends PageParam {
  type?: number // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
}

/** 客户限制配置 Response VO */
export interface CrmCustomerLimitConfigRespVO {
  id: number // 编号
  type: number // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
  userIds?: number[] // 规则适用人群
  deptIds?: number[] // 规则适用部门
  maxCount: number // 数量上限
  dealCountEnabled?: boolean // 成交客户是否占有拥有客户数
  users?: UserSimpleRespVO[] // 规则适用人群名称
  depts?: DeptSimpleRespVO[] // 规则适用部门名称
  createTime: number // 创建时间
}

/** 客户限制配置新增/修改 Request VO */
export interface CrmCustomerLimitConfigSaveReqVO {
  id?: number // 编号
  type: number // 规则类型，参见 CrmCustomerLimitConfigTypeEnum 枚举
  userIds?: number[] // 规则适用人群
  deptIds?: number[] // 规则适用部门
  maxCount: number // 数量上限
  dealCountEnabled?: boolean // 成交客户是否占有拥有客户数（当 type = 1 时）
}

/** 客户限制配置类型 */
export enum LimitConfType {
  CUSTOMER_QUANTITY_LIMIT = 1,
  CUSTOMER_LOCK_LIMIT = 2,
}

/** 查询客户限制配置分页 */
export function getCustomerLimitConfigPage(params: CrmCustomerLimitConfigPageReqVO) {
  return http.get<PageResult<CrmCustomerLimitConfigRespVO>>('/crm/customer-limit-config/page', params)
}

/** 查询客户限制配置 */
export function getCustomerLimitConfig(id: number) {
  return http.get<CrmCustomerLimitConfigRespVO>(`/crm/customer-limit-config/get?id=${id}`)
}

/** 新增客户限制配置 */
export function createCustomerLimitConfig(data: CrmCustomerLimitConfigSaveReqVO) {
  return http.post<number>('/crm/customer-limit-config/create', data)
}

/** 更新客户限制配置 */
export function updateCustomerLimitConfig(data: CrmCustomerLimitConfigSaveReqVO) {
  return http.put<boolean>('/crm/customer-limit-config/update', data)
}

/** 删除客户限制配置 */
export function deleteCustomerLimitConfig(id: number) {
  return http.delete<boolean>(`/crm/customer-limit-config/delete?id=${id}`)
}
