import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OA 出差申请新增/修改 Request VO */
export interface OaTravelApplySaveReqVO {
  id?: number // 编号，新建时不传
  reason?: string // 出差事由
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  companion?: string // 同行人
  estimatedPrice?: number // 预计费用（元）
  remark?: string // 备注
  items?: {
    departureAreaId?: number // 出发地区编号
    arrivalAreaId?: number // 到达地区编号
    startTime?: Date // 开始日期
    endTime?: Date // 结束日期
    transportType?: number // 交通方式，字典 oa_transport_type
    remark?: string // 备注
  }[] // 行程明细
  fileUrls?: string[] // 附件地址列表
}

/** OA 出差申请 Response VO */
export interface OaTravelApplyRespVO {
  id: number // 编号
  no?: string // 单据编号
  reason?: string // 出差事由
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  days?: number // 出差天数
  companion?: string // 同行人
  estimatedPrice?: number // 预计费用（元）
  reimburseStatus?: boolean // 报销状态，true 已报销
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  remark?: string // 备注
  creator?: string // 申请人编号
  creatorName?: string // 申请人姓名
  deptId?: number // 申请部门编号
  deptName?: string // 申请部门
  createTime?: Date // 创建时间
  items?: {
    departureAreaId?: number // 出发地区编号
    arrivalAreaId?: number // 到达地区编号
    startTime?: Date // 开始日期
    endTime?: Date // 结束日期
    transportType?: number // 交通方式，字典 oa_transport_type
    remark?: string // 备注
  }[] // 明细
  fileUrls?: string[] // 附件地址列表
}

/** OA 出差申请分页 Request VO */
export interface OaTravelApplyPageReqVO extends PageParam {
  no?: string // 单据编号
  status?: number // 审批状态
  deptId?: number // 申请部门编号
  createTime?: string[] // 创建时间
  reimburseStatus?: boolean // 报销状态
}

/** 查询本人出差申请分页 */
export function getTravelApplyPage(params: OaTravelApplyPageReqVO) {
  return http.get<PageResult<OaTravelApplyRespVO>>('/oa/travel-apply/page', params)
}

/** 查询出差申请详情 */
export function getTravelApply(id: number) {
  return http.get<OaTravelApplyRespVO>('/oa/travel-apply/get', { id })
}

/** 获得本人可关联的已通过出差申请 */
export function getApprovedTravelApplyList() {
  return http.get<OaTravelApplyRespVO[]>('/oa/travel-apply/approved-list')
}

/** 新增出差申请草稿 */
export function createTravelApply(data: OaTravelApplySaveReqVO) {
  return http.post<number>('/oa/travel-apply/create', data)
}

/** 更新出差申请 */
export function updateTravelApply(data: OaTravelApplySaveReqVO) {
  return http.put<boolean>('/oa/travel-apply/update', data)
}

/** 删除出差申请 */
export function deleteTravelApply(id: number) {
  return http.delete<boolean>(`/oa/travel-apply/delete?id=${id}`)
}

/** 提交出差申请 */
export function submitTravelApply(id: number) {
  return http.post<boolean>('/oa/travel-apply/submit', { id })
}

/** 撤回出差申请 */
export function cancelTravelApply(id: number) {
  return http.put<boolean>(`/oa/travel-apply/cancel?id=${id}`)
}
