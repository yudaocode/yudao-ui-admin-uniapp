import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 设备点检记录明细分页 Request VO */
export interface MesDvCheckRecordLinePageReqVO extends PageParam {
  recordId?: number // 点检记录编号
}

/** MES 设备点检记录明细新增/修改 Request VO */
export interface MesDvCheckRecordLineSaveReqVO {
  id?: number // 编号
  recordId: number // 点检记录编号
  subjectId: number // 点检项目编号
  checkStatus: number // 点检结果
  checkResult?: string // 异常描述
  remark?: string // 备注
}

/** MES 设备点检记录明细 Response VO */
export interface MesDvCheckRecordLineRespVO {
  id: number // 编号
  recordId: number // 点检记录编号
  subjectId: number // 点检项目编号
  subjectCode?: string // 项目编码
  subjectName?: string // 项目名称
  subjectType?: number // 项目类型
  subjectContent?: string // 检查内容
  subjectStandard?: string // 检查标准
  checkStatus: number // 点检结果
  checkResult?: string // 异常描述
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询设备点检记录明细分页 */
export function getCheckRecordLinePage(params: MesDvCheckRecordLinePageReqVO) {
  return http.get<PageResult<MesDvCheckRecordLineRespVO>>('/mes/dv/check-record-line/page', params)
}

/** 查询指定点检记录的明细列表 */
export function getCheckRecordLineListByRecordId(recordId: number) {
  return http.get<MesDvCheckRecordLineRespVO[]>('/mes/dv/check-record-line/list-by-record-id', { recordId })
}

/** 查询设备点检记录明细 */
export function getCheckRecordLine(id: number) {
  return http.get<MesDvCheckRecordLineRespVO | null>(`/mes/dv/check-record-line/get?id=${id}`)
}

/** 新增设备点检记录明细 */
export function createCheckRecordLine(data: MesDvCheckRecordLineSaveReqVO) {
  return http.post<number>('/mes/dv/check-record-line/create', data)
}

/** 更新设备点检记录明细 */
export function updateCheckRecordLine(data: MesDvCheckRecordLineSaveReqVO) {
  return http.put<boolean>('/mes/dv/check-record-line/update', data)
}

/** 删除设备点检记录明细 */
export function deleteCheckRecordLine(id: number) {
  return http.delete<boolean>(`/mes/dv/check-record-line/delete?id=${id}`)
}
