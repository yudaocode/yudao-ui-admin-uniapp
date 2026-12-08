import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { downloadApiFile } from '@/utils/download'

/** CRM 客户分页 Request VO */
export interface CrmCustomerPageReqVO extends PageParam {
  name?: string // 客户名称
  mobile?: string // 手机
  industryId?: number // 所属行业
  level?: number // 客户等级
  source?: number // 客户来源
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
  pool?: boolean // 是否为公海数据
  contactStatus?: number // 联系状态
  followUpStatus?: boolean // 跟进状态
}

/** CRM 客户 Response VO */
export interface CrmCustomerRespVO {
  id: number // 编号
  name: string // 客户名称
  followUpStatus: boolean // 跟进状态
  contactLastTime?: Date | string | number // 最后跟进时间
  contactLastContent?: string // 最后跟进内容
  contactNextTime?: Date | string | number // 下次联系时间
  ownerUserId?: number // 负责人的用户编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  lockStatus: boolean // 锁定状态
  dealStatus: boolean // 成交状态
  mobile?: string // 手机
  telephone?: string // 电话
  qq?: string // QQ
  wechat?: string // wechat
  email?: string // email
  areaId?: number // 地区编号
  areaName?: string // 地区名称
  detailAddress?: string // 详细地址
  industryId: number // 所属行业
  level: number // 客户等级
  source: number // 客户来源
  remark?: string // 备注
  createTime: Date | string // 创建时间
  updateTime: Date | string // 更新时间
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  poolDay?: number // 距离加入公海时间
}

/** CRM 客户新增/修改 Request VO */
export interface CrmCustomerSaveReqVO {
  id?: number // 编号
  name: string // 客户名称
  contactNextTime?: Date | string | number // 下次联系时间
  ownerUserId: number // 负责人的用户编号
  mobile?: string // 手机
  telephone?: string // 电话
  qq?: string // QQ
  wechat?: string // 微信
  email?: string // 邮箱
  areaId?: number // 地区编号
  detailAddress?: string // 详细地址
  industryId?: number // 所属行业
  level?: number // 客户等级，参见 CrmCustomerLevelEnum 枚举
  source?: number // 客户来源
  remark?: string // 备注
}

/** CRM 客户转移 Request VO */
export interface CrmCustomerTransferReqVO {
  id: number // 客户编号
  newOwnerUserId: number // 新负责人的用户编号
  oldOwnerPermissionLevel?: number // 老负责人加入团队后的权限级别
  toBizTypes?: number[] // 同时转移
}

/** CRM 客户锁定/解锁 Request VO */
export interface CrmCustomerLockReqVO {
  id?: number // 客户编号
  lockStatus?: boolean // 客户锁定状态
}

/** CRM 客户分配公海给对应负责人 Request VO */
export interface CrmCustomerDistributeReqVO {
  ids: number[] // 客户编号
  ownerUserId: number // 负责人
}

/** 查询客户分页列表 */
export function getCustomerPage(params: CrmCustomerPageReqVO) {
  return http.get<PageResult<CrmCustomerRespVO>>('/crm/customer/page', params)
}

/** 查询待进入公海客户分页列表 */
export function getPutPoolRemindCustomerPage(params: CrmCustomerPageReqVO) {
  return http.get<PageResult<CrmCustomerRespVO>>('/crm/customer/put-pool-remind-page', params)
}

/** 获得待进入公海客户数量 */
export function getPutPoolRemindCustomerCount() {
  return http.get<number>('/crm/customer/put-pool-remind-count')
}

/** 获得今日需联系客户数量 */
export function getTodayContactCustomerCount() {
  return http.get<number>('/crm/customer/today-contact-count')
}

/** 获得分配给我且待跟进的客户数量 */
export function getFollowCustomerCount() {
  return http.get<number>('/crm/customer/follow-count')
}

/** 查询客户详情 */
export function getCustomer(id: number) {
  return http.get<CrmCustomerRespVO>(`/crm/customer/get?id=${id}`)
}

/** 新增客户 */
export function createCustomer(data: CrmCustomerSaveReqVO) {
  return http.post<number>('/crm/customer/create', data)
}

/** 修改客户 */
export function updateCustomer(data: CrmCustomerSaveReqVO) {
  return http.put<boolean>('/crm/customer/update', data)
}

/** 更新客户成交状态 */
export function updateCustomerDealStatus(id: number, dealStatus: boolean) {
  return http.put<boolean>('/crm/customer/update-deal-status', undefined, { id, dealStatus })
}

/** 删除客户 */
export function deleteCustomer(id: number) {
  return http.delete<boolean>(`/crm/customer/delete?id=${id}`)
}

/** 导出客户 Excel */
export function exportCustomer(params: CrmCustomerPageReqVO) {
  return downloadApiFile('/crm/customer/export-excel', params, '客户.xls')
}

/** 获得客户精简列表 */
export function getCustomerSimpleList() {
  return http.get<CrmCustomerRespVO[]>('/crm/customer/simple-list')
}

/** 客户转移 */
export function transferCustomer(data: CrmCustomerTransferReqVO) {
  return http.put<boolean>('/crm/customer/transfer', data)
}

/** 锁定或解锁客户 */
export function lockCustomer(id: number, lockStatus: boolean) {
  const data: CrmCustomerLockReqVO = { id, lockStatus }
  return http.put<boolean>('/crm/customer/lock', data)
}

/** 领取公海客户 */
export function receiveCustomer(ids: number[]) {
  return http.put<boolean>('/crm/customer/receive', undefined, { ids: ids.join(',') })
}

/** 分配公海客户 */
export function distributeCustomer(ids: number[], ownerUserId: number) {
  const data: CrmCustomerDistributeReqVO = { ids, ownerUserId }
  return http.put<boolean>('/crm/customer/distribute', data)
}

/** 客户放入公海 */
export function putCustomerPool(id: number) {
  return http.put<boolean>(`/crm/customer/put-pool?id=${id}`)
}
