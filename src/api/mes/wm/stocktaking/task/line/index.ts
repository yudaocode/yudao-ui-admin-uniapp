import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 盘点任务行分页 Request VO */
export interface MesWmStockTakingTaskLinePageReqVO extends PageParam {
  taskId?: number // 盘点任务编号
}

/** 盘点任务行新增/修改 Request VO */
export interface MesWmStockTakingTaskLineSaveReqVO {
  id?: number // 编号
  taskId: number // 盘点任务编号
  materialStockId?: number // 库存记录编号
  itemId: number // 物料编号
  batchId?: number // 批次编号
  quantity: number // 账面数量
  warehouseId: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  remark?: string // 备注
}

/** MES 盘点任务行 Response VO */
export interface MesWmStockTakingTaskLineRespVO {
  id: number // 编号
  taskId: number // 任务 ID
  materialStockId?: number // 库存台账 ID
  itemId: number // 物料 ID
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  batchId?: number // 批次 ID
  batchCode?: string // 批次编码
  quantity?: number // 账面数量
  takingQuantity?: number // 实盘数量
  differenceQuantity?: number // 差异数量
  warehouseId?: number // 仓库 ID
  warehouseName?: string // 仓库名称
  locationId?: number // 库区 ID
  locationName?: string // 库区名称
  areaId?: number // 库位 ID
  areaName?: string // 库位名称
  status: number // 状态
  remark?: string // 备注
}

/** MES 盘点任务清单行精简信息 */
export interface StockTakingTaskLineSimple {
  id: number
  itemId: number
  itemCode: string
  itemName: string
  specification?: string
  unitMeasureName?: string
  batchCode?: string
  warehouseId: number
  warehouseName: string
  locationId?: number
  locationName?: string
  areaId?: number
  areaName?: string
  quantity: number
}

/** 查询盘点任务清单行分页 */
export function getStockTakingTaskLinePage(params: MesWmStockTakingTaskLinePageReqVO) {
  return http.get<PageResult<MesWmStockTakingTaskLineRespVO>>('/mes/wm/stocktaking-task-line/page', params)
}

/** 查询盘点任务清单行精简列表 */
export function getSimpleStockTakingTaskLineList(taskId: number) {
  return http.get<MesWmStockTakingTaskLineRespVO[]>('/mes/wm/stocktaking-task-line/simple-list', { taskId })
}

/** 查询盘点任务清单行详情 */
export function getStockTakingTaskLine(id: number) {
  return http.get<MesWmStockTakingTaskLineRespVO>('/mes/wm/stocktaking-task-line/get', { id })
}

/** 新增盘点任务清单行 */
export function createStockTakingTaskLine(data: MesWmStockTakingTaskLineSaveReqVO) {
  return http.post<number>('/mes/wm/stocktaking-task-line/create', data)
}

/** 修改盘点任务清单行 */
export function updateStockTakingTaskLine(data: MesWmStockTakingTaskLineSaveReqVO) {
  return http.put<boolean>('/mes/wm/stocktaking-task-line/update', data)
}

/** 删除盘点任务清单行 */
export function deleteStockTakingTaskLine(id: number) {
  return http.delete<boolean>(`/mes/wm/stocktaking-task-line/delete?id=${id}`)
}
