import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OA 出差报销新增/修改 Request VO */
export interface OaTravelReimbursementSaveReqVO {
  id?: number // 编号，新建时不传
  reason?: string // 出差事由
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  travelApplyId?: number // 关联出差申请编号
  remark?: string // 备注
  items?: {
    expenseType?: number // 费用类型，字典 oa_expense_type
    expenseTime?: Date // 发生日期
    departureCity?: string // 出发地
    arrivalCity?: string // 到达地
    price?: number // 金额（元）
    description?: string // 费用说明
  }[] // 费用明细
  fileUrls?: string[] // 附件地址列表
}

/** OA 出差报销 Response VO */
export interface OaTravelReimbursementRespVO {
  id: number // 编号
  no?: string // 单据编号
  reason?: string // 出差事由
  startTime?: Date // 开始日期
  endTime?: Date // 结束日期
  days?: number // 出差天数
  travelApplyId?: number // 关联出差申请编号
  travelApplyNo?: string // 关联出差单号
  totalPrice?: number // 报销总金额（元）
  payStatus?: boolean // 支付状态，true 已支付
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  remark?: string // 备注
  creator?: string // 申请人编号
  creatorName?: string // 申请人姓名
  deptId?: number // 申请部门编号
  deptName?: string // 申请部门
  createTime?: Date // 创建时间
  items?: {
    expenseType?: number // 费用类型，字典 oa_expense_type
    expenseTime?: Date // 发生日期
    departureCity?: string // 出发地
    arrivalCity?: string // 到达地
    price?: number // 金额（元）
    description?: string // 费用说明
  }[] // 明细
  fileUrls?: string[] // 附件地址列表
}

/** OA 差旅报销分页 Request VO */
export interface OaTravelReimbursementPageReqVO extends PageParam {
  no?: string // 单据编号
  status?: number // 审批状态
  deptId?: number // 申请部门编号
  createTime?: string[] // 创建时间
  payStatus?: boolean // 支付状态
}

/** 查询本人出差报销分页 */
export function getTravelReimbursementPage(params: OaTravelReimbursementPageReqVO) {
  return http.get<PageResult<OaTravelReimbursementRespVO>>('/oa/travel-reimbursement/page', params)
}

/** 查询出差报销详情 */
export function getTravelReimbursement(id: number) {
  return http.get<OaTravelReimbursementRespVO>('/oa/travel-reimbursement/get', { id })
}

/** 新增出差报销草稿 */
export function createTravelReimbursement(data: OaTravelReimbursementSaveReqVO) {
  return http.post<number>('/oa/travel-reimbursement/create', data)
}

/** 更新出差报销 */
export function updateTravelReimbursement(data: OaTravelReimbursementSaveReqVO) {
  return http.put<boolean>('/oa/travel-reimbursement/update', data)
}

/** 删除出差报销 */
export function deleteTravelReimbursement(id: number) {
  return http.delete<boolean>(`/oa/travel-reimbursement/delete?id=${id}`)
}

/** 提交出差报销 */
export function submitTravelReimbursement(id: number) {
  return http.post<boolean>('/oa/travel-reimbursement/submit', { id })
}

/** 撤回出差报销 */
export function cancelTravelReimbursement(id: number) {
  return http.put<boolean>(`/oa/travel-reimbursement/cancel?id=${id}`)
}
