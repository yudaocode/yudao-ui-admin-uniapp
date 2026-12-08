import { http } from '@/http/http'

/** MES 采购入库明细新增/修改 Request VO */
export interface MesWmItemReceiptDetailSaveReqVO {
  id?: number // 编号
  lineId: number // 入库单行编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  quantity: number // 上架数量
  batchId?: number // 批次编号
  warehouseId?: number // 仓库编号
  locationId?: number // 库区编号
  areaId?: number // 库位编号
  remark?: string // 备注
}

/** MES 采购入库明细 Response VO */
export interface MesWmItemReceiptDetailRespVO {
  id: number // 编号
  lineId: number // 入库单行编号
  receiptId: number // 入库单编号
  itemId: number // 物料编号
  itemCode?: string // 物料编码
  itemName?: string // 物料名称
  specification?: string // 规格型号
  unitMeasureName?: string // 计量单位名称
  quantity?: number // 上架数量
  batchId?: number // 批次编号
  warehouseId?: number // 仓库编号
  warehouseName?: string // 仓库名称
  locationId?: number // 库区编号
  locationName?: string // 库区名称
  areaId?: number // 库位编号
  areaName?: string // 库位名称
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询采购入库上架明细列表（按行编号） */
export function getItemReceiptDetailListByLineId(lineId: number) {
  return http.get<MesWmItemReceiptDetailRespVO[]>('/mes/wm/item-receipt-detail/list-by-line', { lineId })
}

/** 查询采购入库上架明细详情 */
export function getItemReceiptDetail(id: number) {
  return http.get<MesWmItemReceiptDetailRespVO>(`/mes/wm/item-receipt-detail/get?id=${id}`)
}

/** 新增采购入库上架明细 */
export function createItemReceiptDetail(data: MesWmItemReceiptDetailSaveReqVO) {
  return http.post<number>('/mes/wm/item-receipt-detail/create', data)
}

/** 修改采购入库上架明细 */
export function updateItemReceiptDetail(data: MesWmItemReceiptDetailSaveReqVO) {
  return http.put<boolean>('/mes/wm/item-receipt-detail/update', data)
}

/** 删除采购入库上架明细 */
export function deleteItemReceiptDetail(id: number) {
  return http.delete<boolean>(`/mes/wm/item-receipt-detail/delete?id=${id}`)
}
