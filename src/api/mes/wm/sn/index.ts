import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES SN 码分页 Request VO */
export interface MesWmSnPageReqVO extends PageParam {
  uuid?: string // 批次 UUID
  code?: string // SN 码
  itemId?: number // 物料编号
  batchCode?: string // 批次号
  createTime?: string[] // 创建时间
}

/** MES SN 码生成 Request VO */
export interface MesWmSnGenerateReqVO {
  itemId: number // 物料编号
  batchCode?: string // 批次号
  workOrderId?: number // 生产工单编号
  count: number // 生成数量
}

/** MES SN 码分组 Response VO */
export interface MesWmSnGroupRespVO {
  uuid?: string // 批次 UUID
  count?: number // SN 码数量
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitName?: string // 单位
  batchCode?: string // 批次号
  workOrderId?: number // 生产工单编号
  createTime?: Date // 创建时间
}

/** MES SN 码 Response VO */
export interface MesWmSnRespVO {
  id: number // 编号
  uuid?: string // 批次 UUID
  code?: string // SN 码
  itemId?: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitName?: string // 单位
  batchCode?: string // 批次号
  workOrderId?: number // 生产工单编号
  createTime?: Date // 创建时间
}

/** 生成 SN 码 */
export function generateSnCodes(data: MesWmSnGenerateReqVO) {
  return http.post<boolean>('/mes/wm/sn/generate', data)
}

/** 查询 SN 码分组分页 */
export function getSnGroupPage(params: MesWmSnPageReqVO) {
  return http.get<PageResult<MesWmSnGroupRespVO>>('/mes/wm/sn/group-page', params)
}

/** 查询批次 SN 码明细列表 */
export function getSnListByUuid(uuid: string) {
  return http.get<MesWmSnRespVO[]>('/mes/wm/sn/list-by-uuid', { uuid })
}

/** 批量删除 SN 码（按批次 UUID） */
export function deleteSnBatch(uuid: string) {
  return http.delete<boolean>('/mes/wm/sn/delete-batch', undefined, { uuid })
}
