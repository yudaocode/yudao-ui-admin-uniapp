import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 领料出库单行分页 Request VO */
export interface MesWmProductIssueLinePageReqVO extends PageParam {
  issueId?: number // 领料单编号
}

/** MES 领料出库单行 Save Request VO */
export interface MesWmProductIssueLineSaveReqVO {
  id?: number // 行ID
  issueId: number // 领料单ID
  itemId: number // 物料ID
  quantity: number // 领料数量
  batchId?: number // 批次ID
  remark?: string // 备注
}

/** MES 领料出库单行 Response VO */
export interface MesWmProductIssueLineRespVO {
  id: number // 行ID
  issueId?: number // 领料单ID
  itemId?: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 领料数量
  batchId?: number // 批次ID
  remark?: string // 备注
  createTime?: Date // 创建时间
}

/** 查询领料出库单行分页 */
export function getProductIssueLinePage(params: MesWmProductIssueLinePageReqVO) {
  return http.get<PageResult<MesWmProductIssueLineRespVO>>('/mes/wm/product-issue-line/page', params)
}

/** 查询领料出库单行 */
export function getProductIssueLine(id: number) {
  return http.get<MesWmProductIssueLineRespVO | null>(`/mes/wm/product-issue-line/get?id=${id}`)
}

/** 查询领料出库单行列表（按领料单编号） */
export function getProductIssueLineListByIssueId(issueId: number) {
  return http.get<MesWmProductIssueLineRespVO[]>('/mes/wm/product-issue-line/list-by-issue', { issueId })
}

/** 新增领料出库单行 */
export function createProductIssueLine(data: MesWmProductIssueLineSaveReqVO) {
  return http.post<number>('/mes/wm/product-issue-line/create', data)
}

/** 更新领料出库单行 */
export function updateProductIssueLine(data: MesWmProductIssueLineSaveReqVO) {
  return http.put<boolean>('/mes/wm/product-issue-line/update', data)
}

/** 删除领料出库单行 */
export function deleteProductIssueLine(id: number) {
  return http.delete<boolean>(`/mes/wm/product-issue-line/delete?id=${id}`)
}
