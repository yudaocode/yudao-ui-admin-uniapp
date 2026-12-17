import type { PageParam, PageResult } from '@/http/types'
import type { OaSupplyIssueRespVO } from '@/api/oa/supply/issue'
import { http } from '@/http/http'

/** OA 用品领用申请新增/修改 Request VO */
export interface OaSupplyApplySaveReqVO {
  id?: number // 申请编号
  applyTime?: Date | number // 领用日期
  useType?: number // 使用类型，字典 oa_supply_use_type
  pickupMethod?: number // 领取方式，字典 oa_supply_pickup_method
  reason?: string // 申请事由
  fileUrls?: string[] // 附件地址列表
  remark?: string // 备注
  items?: {
    itemId: number // 办公用品编号
    applyQuantity: number // 领用数量
  }[] // 领用明细
}

/** OA 用品领用申请 Response VO */
export interface OaSupplyApplyRespVO {
  id: number // 申请编号
  no?: string // 申请单号
  applyTime?: Date | number // 领用日期
  useType?: number // 使用类型，字典 oa_supply_use_type
  pickupMethod?: number // 领取方式，字典 oa_supply_pickup_method
  reason?: string // 申请事由
  fileUrls?: string[] // 附件地址列表
  remark?: string // 备注
  creatorName?: string // 申请人
  deptId?: number // 申请部门编号
  deptName?: string // 申请部门
  status?: number // 单据状态，-1 未提交，其余见字典 bpm_process_instance_status
  processInstanceId?: string // 流程实例编号
  createTime?: Date // 创建时间
  items?: OaSupplyIssueRespVO[] // 领用明细
}

/** OA 领用申请分页 Request VO */
export interface OaSupplyApplyPageReqVO extends PageParam {
  no?: string // 申请单号
  status?: number // 单据状态
  deptId?: number // 申请部门编号
  createTime?: string[] // 创建时间范围
}

/** 获得本人用品领用申请分页 */
export function getSupplyApplyPage(params: OaSupplyApplyPageReqVO) {
  return http.get<PageResult<OaSupplyApplyRespVO>>('/oa/supply-apply/page', params)
}

/** 获得用品领用申请详情 */
export function getSupplyApply(id: number) {
  return http.get<OaSupplyApplyRespVO>('/oa/supply-apply/get', { id })
}

/** 创建用品领用申请草稿 */
export function createSupplyApply(data: Partial<OaSupplyApplySaveReqVO>) {
  return http.post<number>('/oa/supply-apply/create', data)
}

/** 更新用品领用申请 */
export function updateSupplyApply(data: Partial<OaSupplyApplySaveReqVO>) {
  return http.put<boolean>('/oa/supply-apply/update', data)
}

/** 删除用品领用申请 */
export function deleteSupplyApply(id: number) {
  return http.delete<boolean>(`/oa/supply-apply/delete?id=${id}`)
}

/** 提交用品领用申请 */
export function submitSupplyApply(id: number) {
  return http.put<boolean>(`/oa/supply-apply/submit?id=${id}`)
}

/** 取消用品领用申请 */
export function cancelSupplyApply(id: number) {
  return http.put<boolean>(`/oa/supply-apply/cancel?id=${id}`)
}
