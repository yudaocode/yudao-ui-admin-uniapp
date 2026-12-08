import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 班组分页 Request VO */
export interface MesCalTeamPageReqVO extends PageParam {
  code?: string // 班组编码
  name?: string // 班组名称
  calendarType?: number // 班组类型
}

/** MES 班组新增/修改 Request VO */
export interface MesCalTeamSaveReqVO {
  id?: number // 班组编号
  code: string // 班组编码
  name: string // 班组名称
  calendarType: number // 班组类型
  remark?: string // 备注
}

/** MES 班组 Response VO */
export interface MesCalTeamRespVO {
  id: number // 班组编号
  code: string // 班组编码
  name: string // 班组名称
  calendarType?: number // 班组类型
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询班组分页 */
export function getTeamPage(params: MesCalTeamPageReqVO) {
  return http.get<PageResult<MesCalTeamRespVO>>(`/mes/cal/team/page`, params)
}

/** 查询班组详情 */
export function getTeam(id: number) {
  return http.get<MesCalTeamRespVO>(`/mes/cal/team/get?id=${id}`)
}

/** 新增班组 */
export function createTeam(data: MesCalTeamSaveReqVO) {
  return http.post<number>(`/mes/cal/team/create`, data)
}

/** 修改班组 */
export function updateTeam(data: MesCalTeamSaveReqVO) {
  return http.put<boolean>(`/mes/cal/team/update`, data)
}

/** 删除班组 */
export function deleteTeam(id: number) {
  return http.delete<boolean>(`/mes/cal/team/delete?id=${id}`)
}

/** 获得班组列表（全量，用于下拉选择） */
export function getTeamList() {
  return http.get<MesCalTeamRespVO[]>(`/mes/cal/team/list`)
}
