import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** HRM 操作日志 */
export interface HrmOperateLogRespVO {
  id?: number // 日志编号
  userId?: number // 操作用户编号
  userType?: number // 操作用户类型
  userName?: string // 操作用户名称
  action?: string // 操作内容
  createTime?: Date // 操作时间
}

/** HRM 操作日志分页 Request VO */
export interface HrmOperateLogPageReqVO extends PageParam {
  bizType: number // 业务类型
  bizId: number // 业务编号
}

/** 查询 HRM 操作日志分页 */
export function getOperateLogPage(params: HrmOperateLogPageReqVO) {
  return http.get<PageResult<HrmOperateLogRespVO>>('/hrm/operate-log/page', params)
}
