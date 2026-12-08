import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 外协发料单行分页 Request VO */
export interface MesWmOutsourceIssueLinePageReqVO extends PageParam {
  issueId?: number // 发料单ID
}

/** MES 外协发料单行新增/修改 Request VO */
export interface MesWmOutsourceIssueLineSaveReqVO {
  id?: number // 行ID
  issueId: number // 发料单ID
  itemId: number // 物料ID
  quantity: number // 发料数量
  materialStockId?: number // 库存ID
  batchId?: number // 批次ID
  remark?: string // 备注
  batchCode?: string // 批次编码
}

/** MES 外协发料单行 Response VO */
export interface MesWmOutsourceIssueLineRespVO {
  id: number // 行ID
  issueId: number // 发料单ID
  itemId: number // 物料ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity: number // 发料数量
  materialStockId?: number // 库存ID
  batchId?: number // 批次ID
  batchCode?: string // 批次编码
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询外协发料单行分页 */
export function getOutsourceIssueLinePage(params: MesWmOutsourceIssueLinePageReqVO) {
  return http.get<PageResult<MesWmOutsourceIssueLineRespVO>>('/mes/wm/outsource-issue-line/page', params)
}

/** 查询外协发料单行详情 */
export function getOutsourceIssueLine(id: number) {
  return http.get<MesWmOutsourceIssueLineRespVO>(`/mes/wm/outsource-issue-line/get?id=${id}`)
}

/** 查询外协发料单行列表（按发料单编号） */
export function getOutsourceIssueLineListByIssueId(issueId: number) {
  return http.get<MesWmOutsourceIssueLineRespVO[]>('/mes/wm/outsource-issue-line/list-by-issue-id', { issueId })
}

/** 新增外协发料单行 */
export function createOutsourceIssueLine(data: MesWmOutsourceIssueLineSaveReqVO) {
  return http.post<number>('/mes/wm/outsource-issue-line/create', data)
}

/** 修改外协发料单行 */
export function updateOutsourceIssueLine(data: MesWmOutsourceIssueLineSaveReqVO) {
  return http.put<boolean>('/mes/wm/outsource-issue-line/update', data)
}

/** 删除外协发料单行 */
export function deleteOutsourceIssueLine(id: number) {
  return http.delete<boolean>(`/mes/wm/outsource-issue-line/delete?id=${id}`)
}
