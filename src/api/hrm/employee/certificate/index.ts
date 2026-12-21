import { http } from '@/http/http'

/** 员工证书 新增/修改 Request VO */
export interface HrmEmployeeCertificateSaveReqVO {
  id?: number // 证书编号
  employeeId?: number // 员工编号
  name?: string // 证书名称
  level?: string // 证书级别
  no?: string // 证书编码
  startTime?: Date // 有效开始日期
  endTime?: Date // 有效结束日期
  issuingAuthority?: string // 发证机构
  issuingTime?: Date // 发证日期
  remark?: string // 备注
  sort?: number // 排序
}

/** 员工证书 Response VO */
export interface HrmEmployeeCertificateRespVO {
  id?: number // 证书编号
  employeeId?: number // 员工编号
  name?: string // 证书名称
  level?: string // 证书级别
  no?: string // 证书编码
  startTime?: Date // 有效开始日期
  endTime?: Date // 有效结束日期
  issuingAuthority?: string // 发证机构
  issuingTime?: Date // 发证日期
  remark?: string // 备注
  sort?: number // 排序
  createTime?: Date // 创建时间
}

/** 查询员工证书列表 */
export function getEmployeeCertificateList(employeeId: number) {
  return http.get<HrmEmployeeCertificateRespVO[]>('/hrm/employee/certificate/list', { employeeId })
}

/** 新增员工证书 */
export function createEmployeeCertificate(data: HrmEmployeeCertificateSaveReqVO) {
  return http.post<number>('/hrm/employee/certificate/create', data)
}

/** 更新员工证书 */
export function updateEmployeeCertificate(data: HrmEmployeeCertificateSaveReqVO) {
  return http.put<boolean>('/hrm/employee/certificate/update', data)
}

/** 删除员工证书 */
export function deleteEmployeeCertificate(id: number) {
  return http.delete<boolean>(`/hrm/employee/certificate/delete?id=${id}`)
}
