import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 设备台账分页 Request VO */
export interface MesDvMachineryPageReqVO extends PageParam {
  code?: string // 设备编码
  name?: string // 设备名称
  brand?: string // 品牌
  machineryTypeId?: number // 设备类型编号
  machineryTypeIds?: number[] // 设备类型编号列表（含子类型，由后端自动填充）
  workshopId?: number // 所属车间编号
  status?: number // 设备状态
}

/** MES 设备台账新增/修改 Request VO */
export interface MesDvMachinerySaveReqVO {
  id?: number // 编号
  code: string // 设备编码
  name: string // 设备名称
  brand?: string // 品牌
  specification?: string // 规格型号
  machineryTypeId: number // 设备类型编号
  workshopId: number // 所属车间编号
  status: number // 设备状态
  lastMaintenTime?: string | Date // 最近保养时间
  lastCheckTime?: string | Date // 最近点检时间
  remark?: string // 备注
}

/** MES 设备台账 Response VO */
export interface MesDvMachineryRespVO {
  id: number // 编号
  code: string // 设备编码
  name: string // 设备名称
  brand?: string // 品牌
  specification?: string // 规格型号
  machineryTypeId: number // 设备类型编号
  machineryTypeName?: string // 设备类型名称
  workshopId: number // 所属车间编号
  workshopName?: string // 所属车间名称
  status: number // 设备状态
  lastMaintenTime?: string | Date // 最近保养时间
  lastCheckTime?: string | Date // 最近点检时间
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询设备分页 */
export function getMachineryPage(params: MesDvMachineryPageReqVO) {
  return http.get<PageResult<MesDvMachineryRespVO>>(`/mes/dv/machinery/page`, params)
}

/** 查询设备详情 */
export function getMachinery(id: number) {
  return http.get<MesDvMachineryRespVO>(`/mes/dv/machinery/get?id=${id}`)
}

/** 新增设备 */
export function createMachinery(data: MesDvMachinerySaveReqVO) {
  return http.post<number>(`/mes/dv/machinery/create`, data)
}

/** 修改设备 */
export function updateMachinery(data: MesDvMachinerySaveReqVO) {
  return http.put<boolean>(`/mes/dv/machinery/update`, data)
}

/** 删除设备 */
export function deleteMachinery(id: number) {
  return http.delete<boolean>(`/mes/dv/machinery/delete?id=${id}`)
}
