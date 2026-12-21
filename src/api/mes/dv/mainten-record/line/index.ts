import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 设备保养记录明细分页 Request VO */
export interface MesDvMaintenRecordLinePageReqVO extends PageParam {
  recordId?: number // 保养记录ID
}

/** MES 设备保养记录明细新增/修改 Request VO */
export interface MesDvMaintenRecordLineSaveReqVO {
  id?: number // 编号
  recordId: number // 保养记录编号
  subjectId: number // 项目编号
  status: number // 保养结果
  result?: string // 异常描述
  remark?: string // 备注
}

/** MES 设备保养记录明细 Response VO */
export interface MesDvMaintenRecordLineRespVO {
  id: number // 编号
  recordId: number // 保养记录编号
  subjectId: number // 项目编号
  subjectName?: string // 项目名称
  subjectContent?: string // 项目内容
  subjectStandard?: string // 项目标准
  status: number // 保养结果
  result?: string // 异常描述
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询设备保养记录明细分页 */
export function getMaintenRecordLinePage(params: MesDvMaintenRecordLinePageReqVO) {
  return http.get<PageResult<MesDvMaintenRecordLineRespVO>>('/mes/dv/mainten-record-line/page', params)
}

/** 查询指定保养记录的明细列表 */
export function getMaintenRecordLineListByRecordId(recordId: number) {
  return http.get<MesDvMaintenRecordLineRespVO[]>('/mes/dv/mainten-record-line/list-by-record-id', { recordId })
}

/** 查询设备保养记录明细 */
export function getMaintenRecordLine(id: number) {
  return http.get<MesDvMaintenRecordLineRespVO | null>(`/mes/dv/mainten-record-line/get?id=${id}`)
}

/** 新增设备保养记录明细 */
export function createMaintenRecordLine(data: MesDvMaintenRecordLineSaveReqVO) {
  return http.post<number>('/mes/dv/mainten-record-line/create', data)
}

/** 更新设备保养记录明细 */
export function updateMaintenRecordLine(data: MesDvMaintenRecordLineSaveReqVO) {
  return http.put<boolean>('/mes/dv/mainten-record-line/update', data)
}

/** 删除设备保养记录明细 */
export function deleteMaintenRecordLine(id: number) {
  return http.delete<boolean>(`/mes/dv/mainten-record-line/delete?id=${id}`)
}
