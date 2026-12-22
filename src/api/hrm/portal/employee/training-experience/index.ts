import type { HrmEmployeeTrainingExperienceRespVO } from '@/api/hrm/employee/training-experience'
import { http } from '@/http/http'

/** 查询当前员工的培训经历列表 */
export function getEmployeeTrainingExperienceList() {
  return http.get<HrmEmployeeTrainingExperienceRespVO[]>('/hrm/portal/employee/training-experience/list')
}
