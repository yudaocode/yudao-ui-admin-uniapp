import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { downloadApiFile } from '@/utils/download'

/** 商机分页 Request VO */
export interface CrmBusinessPageReqVO extends PageParam {
  name?: string // 商机名称
  customerId?: number // 客户编号
  contactId?: number // 联系人编号
  sceneType?: number // 场景类型，参见 CrmSceneTypeEnum 枚举
}

/** CRM 商机创建/更新 Request VO */
export interface CrmBusinessSaveReqVO {
  id?: number // 主键
  name: string // 商机名称
  customerId: number // 客户编号
  contactNextTime?: Date | string | number // 下次联系时间
  ownerUserId: number // 负责人用户编号
  statusTypeId: number // 商机状态组编号
  dealTime?: Date | string | number // 预计成交日期
  discountPercent: number // 整单折扣
  remark?: string // 备注
  contactId?: number // 联系人编号
  products?: CrmBusinessProductSaveReqVO[] // 产品列表
}

/** 商机产品 Request VO */
export interface CrmBusinessProductSaveReqVO {
  productId: number // 产品编号
  productPrice: number // 产品单价
  businessPrice: number // 商机价格
  count: number // 产品数量
}

/** CRM 商机 Response VO */
export interface CrmBusinessRespVO {
  id: number // 编号
  name: string // 商机名称
  customerId: number // 客户编号
  customerName: string // 客户名称
  followUpStatus: boolean // 跟进状态
  contactLastTime?: Date | string | number // 最后跟进时间
  contactNextTime?: Date | string | number // 下次联系时间
  ownerUserId?: number // 负责人的用户编号
  ownerUserName?: string // 负责人名字
  ownerUserDeptName?: string // 负责人部门
  statusTypeId: number // 商机状态组编号
  statusTypeName: string // 商机状组名字
  statusId: number // 商机状态编号
  statusName: string // 状态名称
  endStatus?: number // 结束状态
  endRemark?: string // 结束时的备注
  dealTime?: Date | string | number // 预计成交日期
  totalProductPrice?: number // 产品总金额
  discountPercent?: number // 整单折扣
  totalPrice?: number // 商机总金额
  remark?: string // 备注
  creator?: string // 创建人
  creatorName?: string // 创建人名字
  createTime: Date | string // 创建时间
  updateTime: Date | string // 更新时间
  products?: CrmBusinessProductRespVO[] // 产品列表
}

/** 商机产品 Response VO */
export interface CrmBusinessProductRespVO {
  id: number // 编号
  productId: number // 产品编号
  productName: string // 产品名称
  productNo: string // 产品条码
  productUnit: number // 产品单位
  productPrice: number // 产品单价
  businessPrice: number // 商机价格
  count: number // 产品数量
  totalPrice: number // 总计价格
}

/** CRM 商机更新状态 Request VO */
export interface CrmBusinessUpdateStatusReqVO {
  id: number // 商机编号
  statusId?: number // 状态编号
  endStatus?: number // 结束状态，参见 CrmBusinessEndStatusEnum 枚举
}

/** 商机转移 Request VO */
export interface CrmBusinessTransferReqVO {
  id: number // 商机编号
  newOwnerUserId: number // 新负责人的用户编号
  oldOwnerPermissionLevel?: number // 老负责人加入团队后的权限级别
}

/** 查询商机分页列表 */
export function getBusinessPage(params: CrmBusinessPageReqVO) {
  return http.get<PageResult<CrmBusinessRespVO>>('/crm/business/page', params)
}

/** 查询指定客户下的商机分页列表 */
export function getBusinessPageByCustomer(params: CrmBusinessPageReqVO) {
  return http.get<PageResult<CrmBusinessRespVO>>('/crm/business/page-by-customer', params)
}

/** 查询指定客户下的商机列表（不分页） */
export function getBusinessListByCustomer(customerId: number) {
  return http.get<CrmBusinessRespVO[]>(`/crm/business/list-by-customer?customerId=${customerId}`)
}

/** 查询商机详情 */
export function getBusiness(id: number) {
  return http.get<CrmBusinessRespVO>(`/crm/business/get?id=${id}`)
}

/** 获得商机精简列表 */
export function getSimpleBusinessList() {
  return http.get<CrmBusinessRespVO[]>('/crm/business/simple-all-list')
}

/** 新增商机 */
export function createBusiness(data: CrmBusinessSaveReqVO) {
  return http.post<number>('/crm/business/create', data)
}

/** 修改商机 */
export function updateBusiness(data: CrmBusinessSaveReqVO) {
  return http.put<boolean>('/crm/business/update', data)
}

/** 修改商机状态 */
export function updateBusinessStatus(data: CrmBusinessUpdateStatusReqVO) {
  return http.put<boolean>('/crm/business/update-status', data)
}

/** 删除商机 */
export function deleteBusiness(id: number) {
  return http.delete<boolean>(`/crm/business/delete?id=${id}`)
}

/** 导出商机 Excel */
export function exportBusiness(params: CrmBusinessPageReqVO) {
  return downloadApiFile('/crm/business/export-excel', params, '商机.xls')
}

/** 查询指定联系人下的商机分页列表 */
export function getBusinessPageByContact(params: CrmBusinessPageReqVO) {
  return http.get<PageResult<CrmBusinessRespVO>>('/crm/business/page-by-contact', params)
}

/** 查询指定联系人下的商机列表（不分页） */
export function getBusinessListByContact(contactId: number) {
  return http.get<CrmBusinessRespVO[]>(`/crm/business/list-by-contact?contactId=${contactId}`)
}

/** 商机转移 */
export function transferBusiness(data: CrmBusinessTransferReqVO) {
  return http.put<boolean>('/crm/business/transfer', data)
}
