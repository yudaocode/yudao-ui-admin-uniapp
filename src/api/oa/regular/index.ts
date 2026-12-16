import { http } from '@/http/http'
import type { PageParam, PageResult } from '@/http/types'

/** OA 转正申请新增/修改 Request VO */
export interface OaRegularApplySaveReqVO {
  id?: number // 申请编号
  title: string // 标题
  urgency: number // 紧急程度，字典 oa_apply_urgency
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  experience?: string // 试用期心得
  understanding?: string // 岗位职责理解
  growth?: string // 试用期成长
  deficiency?: string // 目前不足
  improvement?: string // 工作改进
  suggestion?: string // 产品意见建议
}

/** OA 转正申请 Response VO */
export interface OaRegularApplyRespVO {
  id: number // 申请编号
  title: string // 标题
  urgency: number // 紧急程度，字典 oa_apply_urgency
  startTime?: Date // 开始时间
  endTime?: Date // 结束时间
  days?: number // 试用期天数
  experience?: string // 试用期心得
  understanding?: string // 岗位职责理解
  growth?: string // 试用期成长
  deficiency?: string // 目前不足
  improvement?: string // 工作改进
  suggestion?: string // 产品意见建议
  status?: number // 审批状态，-1 未提交，其余见字典 bpm_process_instance_status
  processInstanceId?: string // 流程实例编号
  creator?: string // 创建人编号
  creatorName?: string // 创建人姓名
  createTime?: Date // 创建时间
}

/** OA 转正申请分页 Request VO */
export interface OaRegularApplyPageReqVO extends PageParam {
  title?: string // 标题
  status?: number // 审批状态
}

/** 创建转正申请草稿 */
export function createRegularApply(data: OaRegularApplySaveReqVO) {
  return http.post<number>('/oa/regular-apply/create', data)
}

/** 更新转正申请草稿 */
export function updateRegularApply(data: OaRegularApplySaveReqVO) {
  return http.put<boolean>('/oa/regular-apply/update', data)
}

/** 提交转正申请 */
export function submitRegularApply(id: number) {
  return http.post<boolean>('/oa/regular-apply/submit', { id })
}

/** 获得本人转正申请分页 */
export function getRegularApplyPage(params: OaRegularApplyPageReqVO) {
  return http.get<PageResult<OaRegularApplyRespVO>>('/oa/regular-apply/page', params)
}

/** 获得转正申请详情 */
export function getRegularApply(id: number) {
  return http.get<OaRegularApplyRespVO>('/oa/regular-apply/get', { id })
}
