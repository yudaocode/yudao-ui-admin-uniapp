import type { HrmAttendanceMonthDetailRespVO } from '@/api/hrm/attendance/statistics'
import { http } from '@/http/http'
import { downloadApiFile } from '@/utils/download'

/** 获得我的月度考勤详情 */
export function getAttendanceMonthDetail(params?: { year?: number, month?: number }) {
  return http.get<HrmAttendanceMonthDetailRespVO>('/hrm/portal/attendance/statistics/month-detail', params)
}

/** 导出我的月度考勤日报 Excel */
export function exportPortalAttendanceMonthDetail(year: number, month: number) {
  return downloadApiFile(
    '/hrm/portal/attendance/statistics/export-excel',
    { year, month },
    `${year}年${String(month).padStart(2, '0')}月个人考勤日报.xls`,
  )
}
