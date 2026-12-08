import { http } from '@/http/http'

/** MES 假期设置新增/修改 Request VO */
export interface MesCalHolidaySaveReqVO {
  id?: number // 编号
  day: string | number | Date // 日期
  type: number // 日期类型
  remark?: string // 备注
}

/** MES 假期设置 Response VO */
export interface MesCalHolidayRespVO {
  id: number // 编号
  day?: string | number | Date // 日期
  type?: number // 日期类型
  remark?: string // 备注
}

/** 查询假期设置列表（支持可选日期范围过滤） */
export function getHolidayList(params?: Record<string, any>) {
  return http.get<MesCalHolidayRespVO[]>(`/mes/cal/holiday/list`, params)
}

/** 根据日期查询假期设置 */
export function getHolidayByDay(day: string) {
  return http.get<MesCalHolidayRespVO>(`/mes/cal/holiday/get-by-day`, { day })
}

/** 保存假期设置（含 upsert 逻辑） */
export function saveHoliday(data: MesCalHolidaySaveReqVO) {
  return http.post<number>(`/mes/cal/holiday/save`, data)
}
