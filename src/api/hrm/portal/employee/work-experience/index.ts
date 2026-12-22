import type { HrmEmployeeWorkExperienceRespVO } from '@/api/hrm/employee/work-experience'
import { http } from '@/http/http'

/** 查询当前员工的工作经历列表 */
export function getEmployeeWorkExperienceList() {
  return http.get<HrmEmployeeWorkExperienceRespVO[]>('/hrm/portal/employee/work-experience/list')
}
