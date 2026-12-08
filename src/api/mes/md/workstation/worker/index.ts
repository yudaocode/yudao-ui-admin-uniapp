import { http } from '@/http/http'

/** MES 人力资源新增/修改 Request VO */
export interface MesMdWorkstationWorkerSaveReqVO {
  id?: number // 编号
  workstationId: number // 工作站编号
  postId: number // 岗位编号
  quantity: number // 数量
  remark?: string // 备注
}

/** MES 人力资源 Response VO */
export interface MesMdWorkstationWorkerRespVO {
  id: number // 编号
  workstationId: number // 工作站编号
  postId: number // 岗位编号
  postName?: string // 岗位名称
  quantity?: number // 数量
  remark?: string // 备注
  createTime?: number // 创建时间
}

/** 查询人力资源列表 */
export function getWorkstationWorkerList(workstationId: number) {
  return http.get<MesMdWorkstationWorkerRespVO[]>(`/mes/md-workstation-worker/list-by-workstation?workstationId=${workstationId}`)
}

/** 新增人力资源 */
export function createWorkstationWorker(data: MesMdWorkstationWorkerSaveReqVO) {
  return http.post<number>(`/mes/md-workstation-worker/create`, data)
}

/** 修改人力资源 */
export function updateWorkstationWorker(data: MesMdWorkstationWorkerSaveReqVO) {
  return http.put<boolean>(`/mes/md-workstation-worker/update`, data)
}

/** 删除人力资源 */
export function deleteWorkstationWorker(id: number) {
  return http.delete<boolean>(`/mes/md-workstation-worker/delete?id=${id}`)
}
