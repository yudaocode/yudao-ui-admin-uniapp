import { http } from '@/http/http'

/** MES 工装夹具资源新增/修改 Request VO */
export interface MesMdWorkstationToolSaveReqVO {
  id?: number // 编号
  workstationId: number // 工作站编号
  toolTypeId: number // 工具类型编号
  quantity: number // 数量
  remark?: string // 备注
}

/** MES 工装夹具资源 Response VO */
export interface MesMdWorkstationToolRespVO {
  id: number // 编号
  workstationId: number // 工作站编号
  toolTypeId: number // 工具类型编号
  toolTypeName?: string // 工具类型名称
  quantity?: number // 数量
  remark?: string // 备注
  createTime?: number // 创建时间
}

/** 查询工装夹具资源列表 */
export function getWorkstationToolList(workstationId: number) {
  return http.get<MesMdWorkstationToolRespVO[]>(`/mes/md-workstation-tool/list-by-workstation?workstationId=${workstationId}`)
}

/** 新增工装夹具资源 */
export function createWorkstationTool(data: MesMdWorkstationToolSaveReqVO) {
  return http.post<number>(`/mes/md-workstation-tool/create`, data)
}

/** 更新工装夹具资源 */
export function updateWorkstationTool(data: MesMdWorkstationToolSaveReqVO) {
  return http.put<boolean>(`/mes/md-workstation-tool/update`, data)
}

/** 删除工装夹具资源 */
export function deleteWorkstationTool(id: number) {
  return http.delete<boolean>(`/mes/md-workstation-tool/delete?id=${id}`)
}
