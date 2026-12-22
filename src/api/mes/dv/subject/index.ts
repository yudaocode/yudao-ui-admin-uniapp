import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 点检保养项目分页 Request VO */
export interface MesDvSubjectPageReqVO extends PageParam {
  code?: string // 项目编码
  name?: string // 项目名称
  type?: number // 项目类型
  status?: number // 状态
}

/** MES 点检保养项目新增/修改 Request VO */
export interface MesDvSubjectSaveReqVO {
  id?: number // 编号
  code: string // 项目编码
  name?: string // 项目名称
  type: number // 项目类型
  content: string // 项目内容
  standard?: string // 标准
  status: number // 状态
  remark?: string // 备注
}

/** MES 点检保养项目 Response VO */
export interface MesDvSubjectRespVO {
  id: number // 编号
  code: string // 项目编码
  name?: string // 项目名称
  type: number // 项目类型
  content: string // 项目内容
  standard?: string // 标准
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 查询点检保养项目分页 */
export function getSubjectPage(params: MesDvSubjectPageReqVO) {
  return http.get<PageResult<MesDvSubjectRespVO>>(`/mes/dv/subject/page`, params)
}

/** 查询点检保养项目 */
export function getSubject(id: number) {
  return http.get<MesDvSubjectRespVO | null>(`/mes/dv/subject/get?id=${id}`)
}

/** 新增点检保养项目 */
export function createSubject(data: MesDvSubjectSaveReqVO) {
  return http.post<number>(`/mes/dv/subject/create`, data)
}

/** 更新点检保养项目 */
export function updateSubject(data: MesDvSubjectSaveReqVO) {
  return http.put<boolean>(`/mes/dv/subject/update`, data)
}

/** 删除点检保养项目 */
export function deleteSubject(id: number) {
  return http.delete<boolean>(`/mes/dv/subject/delete?id=${id}`)
}
