import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OA 加班申请新增/修改 Request VO */
export interface OaOvertimeApplySaveReqVO {
  id?: number // 申请编号
  title: string // 标题
  urgency: number // 紧急程度，字典 oa_apply_urgency
  type: number // 加班类型，字典 oa_overtime_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  reason?: string // 申请原因
}

/** OA 加班申请 Response VO */
export interface OaOvertimeApplyRespVO {
  id: number // 申请编号
  title: string // 标题
  urgency: number // 紧急程度，字典 oa_apply_urgency
  type: number // 加班类型，字典 oa_overtime_type
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  days?: number // 加班天数
  reason?: string // 申请原因
  status?: number // 审批状态，-1 未提交，其余见字典 bpm_process_instance_status
  processInstanceId?: string // 流程实例编号
  creator?: string // 创建人编号
  creatorName?: string // 创建人姓名
  createTime?: Date // 创建时间
}

/** OA 加班申请分页 Request VO */
export interface OaOvertimeApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 新增加班申请草稿 */
export function createOvertimeApply(data: OaOvertimeApplySaveReqVO) {
  return http.post<number>('/oa/overtime-apply/create', data)
}

/** 更新加班申请草稿 */
export function updateOvertimeApply(data: OaOvertimeApplySaveReqVO) {
  return http.put<boolean>('/oa/overtime-apply/update', data)
}

/** 提交加班申请 */
export function submitOvertimeApply(id: number) {
  return http.post<boolean>('/oa/overtime-apply/submit', { id })
}

/** 查询本人加班申请分页 */
export function getOvertimeApplyPage(params: OaOvertimeApplyPageReqVO) {
  return http.get<PageResult<OaOvertimeApplyRespVO>>('/oa/overtime-apply/page', params)
}

/** 查询加班申请详情 */
export function getOvertimeApply(id: number) {
  return http.get<OaOvertimeApplyRespVO>('/oa/overtime-apply/get', { id })
}
