import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** ERP 仓库分页 Request VO */
export interface ErpWarehousePageReqVO extends PageParam {
  name?: string // 仓库名称
  status?: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 仓库新增/修改 Request VO */
export interface ErpWarehouseSaveReqVO {
  id?: number // 仓库编号
  name: string // 仓库名称
  address?: string // 仓库地址
  sort: number // 排序
  remark?: string // 备注
  principal?: string // 负责人
  warehousePrice?: number // 仓储费，单位：元
  truckagePrice?: number // 搬运费，单位：元
  status: number // 开启状态，参见 CommonStatusEnum 枚举
}

/** ERP 仓库 Response VO */
export interface ErpWarehouseRespVO {
  id: number // 仓库编号
  name: string // 仓库名称
  address?: string // 仓库地址
  sort: number // 排序
  remark?: string // 备注
  principal?: string // 负责人
  warehousePrice?: number // 仓储费，单位：元
  truckagePrice?: number // 搬运费，单位：元
  status: number // 开启状态，参见 CommonStatusEnum 枚举
  defaultStatus?: boolean // 是否默认
  createTime: Date // 创建时间
}

/** 查询仓库分页 */
export function getWarehousePage(params: ErpWarehousePageReqVO) {
  return http.get<PageResult<ErpWarehouseRespVO>>('/erp/warehouse/page', params)
}

/** 查询仓库精简列表 */
export function getSimpleWarehouseList(status?: number) {
  return http.get<ErpWarehouseRespVO[]>('/erp/warehouse/simple-list', { status })
}

/** 查询仓库 */
export function getWarehouse(id: number) {
  return http.get<ErpWarehouseRespVO | null>(`/erp/warehouse/get?id=${id}`)
}

/** 新增仓库 */
export function createWarehouse(data: ErpWarehouseSaveReqVO) {
  return http.post<number>('/erp/warehouse/create', data)
}

/** 更新仓库 */
export function updateWarehouse(data: ErpWarehouseSaveReqVO) {
  return http.put<boolean>('/erp/warehouse/update', data)
}

/** 更新仓库默认状态 */
export function updateWarehouseDefaultStatus(id: number, defaultStatus: boolean) {
  return http.put<boolean>('/erp/warehouse/update-default-status', undefined, { id, defaultStatus })
}

/** 删除仓库 */
export function deleteWarehouse(id: number) {
  return http.delete<boolean>(`/erp/warehouse/delete?id=${id}`)
}
