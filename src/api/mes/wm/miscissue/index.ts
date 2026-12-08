import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 杂项出库单分页 Request VO */
export interface MesWmMiscIssuePageReqVO extends PageParam {
  code?: string // 出库单编号
  name?: string // 出库单名称
  type?: number // 杂项类型
  sourceDocCode?: string // 来源单据编号
  sourceDocType?: string // 来源单据类型
  status?: number // 状态
  issueDate?: string[] // 出库日期范围
}

/** MES 杂项出库单新增/修改 Request VO */
export interface MesWmMiscIssueSaveReqVO {
  id?: number // 编号
  code: string // 出库单编号
  name: string // 出库单名称
  type: number // 杂项类型
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据ID
  sourceDocCode?: string // 来源单据编号
  issueDate: string | number | Date // 出库日期
  remark?: string // 备注
}

/** MES 杂项出库单 Response VO */
export interface MesWmMiscIssueRespVO {
  id: number // 编号
  code: string // 出库单编号
  name: string // 出库单名称
  type: number // 杂项类型
  sourceDocType?: string // 来源单据类型
  sourceDocId?: number // 来源单据ID
  sourceDocCode?: string // 来源单据编号
  issueDate: string | number | Date // 出库日期
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询杂项出库单分页 */
export function getMiscIssuePage(params: MesWmMiscIssuePageReqVO) {
  return http.get<PageResult<MesWmMiscIssueRespVO>>('/mes/wm/misc-issue/page', params)
}

/** 查询杂项出库单详情 */
export function getMiscIssue(id: number) {
  return http.get<MesWmMiscIssueRespVO>(`/mes/wm/misc-issue/get?id=${id}`)
}

/** 新增杂项出库单 */
export function createMiscIssue(data: MesWmMiscIssueSaveReqVO) {
  return http.post<number>('/mes/wm/misc-issue/create', data)
}

/** 修改杂项出库单 */
export function updateMiscIssue(data: MesWmMiscIssueSaveReqVO) {
  return http.put<boolean>('/mes/wm/misc-issue/update', data)
}

/** 删除杂项出库单 */
export function deleteMiscIssue(id: number) {
  return http.delete<boolean>(`/mes/wm/misc-issue/delete?id=${id}`)
}

/** 提交杂项出库单 */
export function submitMiscIssue(id: number) {
  return http.put<boolean>(`/mes/wm/misc-issue/submit?id=${id}`)
}

/** 执行出库 */
export function finishMiscIssue(id: number) {
  return http.put<boolean>(`/mes/wm/misc-issue/finish?id=${id}`)
}

/** 取消杂项出库单 */
export function cancelMiscIssue(id: number) {
  return http.put<boolean>(`/mes/wm/misc-issue/cancel?id=${id}`)
}

/** 校验杂项出库单数量 */
export function checkMiscIssueQuantity(id: number) {
  return http.get<boolean>(`/mes/wm/misc-issue/check-quantity?id=${id}`)
}
