import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OA 请假申请新增/修改 Request VO */
export interface OaLeaveApplySaveReqVO {
  id?: number // 申请编号
  title: string // 标题
  urgency: number // 紧急程度，字典 oa_apply_urgency
  type: number // 请假类型，字典 oa_leave_type
  startTime: Date // 开始时间
  endTime: Date // 结束时间
  reason: string // 申请原因
  fileUrls?: string[] // 附件地址列表
}

/** OA 请假申请 Response VO */
export interface OaLeaveApplyRespVO {
  id: number // 申请编号
  title: string // 标题
  urgency: number // 紧急程度，字典 oa_apply_urgency
  type: number // 请假类型，字典 oa_leave_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  days?: number // 请假天数
  reason?: string // 申请原因
  status?: number // 审批状态，-1 未提交，其余见字典 bpm_process_instance_status
  processInstanceId?: string // 流程实例编号
  fileUrls?: string[] // 附件地址列表
  creator?: string // 创建人编号
  creatorName?: string // 创建人姓名
  createTime?: Date // 创建时间
}

/** OA 请假申请分页 Request VO */
export interface OaLeaveApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增请假申请草稿 */
export function createLeaveApply(data: OaLeaveApplySaveReqVO) {
  return http.post<number>('/oa/leave-apply/create', data)
}

/** 更新请假申请草稿 */
export function updateLeaveApply(data: OaLeaveApplySaveReqVO) {
  return http.put<boolean>('/oa/leave-apply/update', data)
}

/** 提交请假申请 */
export function submitLeaveApply(id: number) {
  return http.post<boolean>('/oa/leave-apply/submit', { id })
}

/** 查询本人请假申请分页 */
export function getLeaveApplyPage(params: OaLeaveApplyPageReqVO) {
  return http.get<PageResult<OaLeaveApplyRespVO>>('/oa/leave-apply/page', params)
}

/** 查询请假申请详情 */
export function getLeaveApply(id: number) {
  return http.get<OaLeaveApplyRespVO>('/oa/leave-apply/get', { id })
}
