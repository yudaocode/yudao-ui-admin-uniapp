import type { HrmEmployeeCertificateRespVO } from '@/api/hrm/employee/certificate'
import { http } from '@/http/http'

/** 查询当前员工的证书列表 */
export function getEmployeeCertificateList() {
  return http.get<HrmEmployeeCertificateRespVO[]>('/hrm/portal/employee/certificate/list')
}
