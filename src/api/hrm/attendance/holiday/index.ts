import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 考勤节假日新增/修改 Request VO */
export interface HrmAttendanceHolidaySaveReqVO {
  id?: number // 节假日编号
  date?: Date // 日期
  type: number // 日期类型
}

/** 考勤节假日 Response VO */
export interface HrmAttendanceHolidayRespVO {
  id: number // 节假日编号
  date?: Date // 日期
  type: number // 日期类型
  createTime?: Date // 创建时间
}

/** HRM 考勤节假日分页 Request VO */
export interface HrmAttendanceHolidayPageReqVO extends PageParam {
  date?: string[] // 日期范围
  type?: number // 节假日类型
}

/** 查询考勤节假日分页 */
export function getAttendanceHolidayPage(params: HrmAttendanceHolidayPageReqVO) {
  return http.get<PageResult<HrmAttendanceHolidayRespVO>>('/hrm/attendance/holiday/page', params)
}

/** 查询考勤节假日 */
export function getAttendanceHoliday(id: number) {
  return http.get<HrmAttendanceHolidayRespVO | null>(`/hrm/attendance/holiday/get?id=${id}`)
}

/** 新增考勤节假日 */
export function createAttendanceHoliday(data: HrmAttendanceHolidaySaveReqVO) {
  return http.post<number>('/hrm/attendance/holiday/create', data)
}

/** 更新考勤节假日 */
export function updateAttendanceHoliday(data: HrmAttendanceHolidaySaveReqVO) {
  return http.put<boolean>('/hrm/attendance/holiday/update', data)
}

/** 删除考勤节假日 */
export function deleteAttendanceHoliday(id: number) {
  return http.delete<boolean>(`/hrm/attendance/holiday/delete?id=${id}`)
}
