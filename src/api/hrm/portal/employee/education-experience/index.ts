import type { HrmEmployeeEducationExperienceRespVO } from '@/api/hrm/employee/education-experience'
import { http } from '@/http/http'

/** 查询当前员工的教育经历列表 */
export function getEmployeeEducationExperienceList() {
  return http.get<HrmEmployeeEducationExperienceRespVO[]>('/hrm/portal/employee/education-experience/list')
}
