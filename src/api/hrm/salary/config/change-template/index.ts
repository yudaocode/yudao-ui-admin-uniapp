import { http } from '@/http/http'

/** 调薪项 */
export interface HrmSalaryChangeOptionVO {
  name: string // 薪资项名称
  code: number // 薪资项编码
}

/** 调薪模板新增/修改 Request VO */
export interface HrmSalaryChangeTemplateSaveReqVO {
  id?: number // 调薪模板编号
  name: string // 模板名称
  defaultStatus: boolean // 是否默认模板
  options: HrmSalaryChangeOptionVO[] // 调薪项配置
}

/** 调薪模板 Response VO */
export interface HrmSalaryChangeTemplateRespVO {
  id: number // 调薪模板编号
  name: string // 模板名称
  defaultStatus: boolean // 是否默认模板
  options: HrmSalaryChangeOptionVO[] // 调薪项配置
  createTime?: Date // 创建时间
}

/** 查询调薪模板列表 */
export function getSalaryChangeTemplateList() {
  return http.get<HrmSalaryChangeTemplateRespVO[]>('/hrm/salary/change-template/list')
}

/** 查询调薪模板 */
export function getSalaryChangeTemplate(id: number) {
  return http.get<HrmSalaryChangeTemplateRespVO | null>(`/hrm/salary/change-template/get?id=${id}`)
}

/** 新增调薪模板 */
export function createSalaryChangeTemplate(data: HrmSalaryChangeTemplateSaveReqVO) {
  return http.post<number>('/hrm/salary/change-template/create', data)
}

/** 更新调薪模板 */
export function updateSalaryChangeTemplate(data: HrmSalaryChangeTemplateSaveReqVO) {
  return http.put<boolean>('/hrm/salary/change-template/update', data)
}

/** 删除调薪模板 */
export function deleteSalaryChangeTemplate(id: number) {
  return http.delete<boolean>(`/hrm/salary/change-template/delete?id=${id}`)
}
