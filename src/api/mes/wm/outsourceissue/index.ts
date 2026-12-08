import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 外协发料单分页 Request VO */
export interface MesWmOutsourceIssuePageReqVO extends PageParam {
  code?: string // 发料单编号
  name?: string // 发料单名称
  vendorId?: number // 供应商ID
  workOrderId?: number // 生产工单ID
  issueDate?: string[] // 发料日期
}

/** MES 外协发料单新增/修改 Request VO */
export interface MesWmOutsourceIssueSaveReqVO {
  id?: number // 发料单ID
  code: string // 发料单编号
  name: string // 发料单名称
  vendorId?: number // 供应商ID
  workOrderId: number // 生产工单ID
  issueDate?: string | number | Date // 发料日期
  remark?: string // 备注
}

/** MES 外协发料单 Response VO */
export interface MesWmOutsourceIssueRespVO {
  id: number // 发料单ID
  code: string // 发料单编号
  name: string // 发料单名称
  vendorId: number // 供应商ID
  vendorCode?: string // 供应商编码
  vendorName?: string // 供应商名称
  workOrderId?: number // 生产工单ID
  workOrderCode?: string // 生产工单编码
  workOrderName?: string // 生产工单名称
  issueDate: string | number | Date // 发料日期
  status: number // 单据状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询外协发料单分页 */
export function getOutsourceIssuePage(params: MesWmOutsourceIssuePageReqVO) {
  return http.get<PageResult<MesWmOutsourceIssueRespVO>>('/mes/wm/outsource-issue/page', params)
}

/** 查询外协发料单详情 */
export function getOutsourceIssue(id: number) {
  return http.get<MesWmOutsourceIssueRespVO>(`/mes/wm/outsource-issue/get?id=${id}`)
}

/** 新增外协发料单 */
export function createOutsourceIssue(data: MesWmOutsourceIssueSaveReqVO) {
  return http.post<number>('/mes/wm/outsource-issue/create', data)
}

/** 修改外协发料单 */
export function updateOutsourceIssue(data: MesWmOutsourceIssueSaveReqVO) {
  return http.put<boolean>('/mes/wm/outsource-issue/update', data)
}

/** 删除外协发料单 */
export function deleteOutsourceIssue(id: number) {
  return http.delete<boolean>(`/mes/wm/outsource-issue/delete?id=${id}`)
}

/** 提交到待拣货 */
export function submitOutsourceIssue(id: number) {
  return http.put<boolean>(`/mes/wm/outsource-issue/submit?id=${id}`)
}

/** 执行拣货 */
export function stockOutsourceIssue(id: number) {
  return http.put<boolean>(`/mes/wm/outsource-issue/stock?id=${id}`)
}

/** 完成外协发料出库 */
export function finishOutsourceIssue(id: number) {
  return http.put<boolean>(`/mes/wm/outsource-issue/finish?id=${id}`)
}

/** 取消外协发料单 */
export function cancelOutsourceIssue(id: number) {
  return http.put<boolean>(`/mes/wm/outsource-issue/cancel?id=${id}`)
}

/** 校验外协发料单数量 */
export function checkOutsourceIssueQuantity(id: number) {
  return http.get<boolean>(`/mes/wm/outsource-issue/check-quantity?id=${id}`)
}
