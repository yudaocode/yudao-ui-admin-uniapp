import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** HRM 操作日志 */
export interface HrmOperateLogRespVO {
  id?: number // 日志编号
  userId?: number // 操作人用户编号
  userType?: number // 操作人用户类型
  userName?: string // 操作人用户名称
  action?: string // 操作内容
  createTime?: Date // 创建时间
}

/** HRM 操作日志分页 Request VO */
export interface HrmOperateLogPageReqVO extends PageParam {
  bizType: number // 业务类型
  bizId: number // 业务编号
}

/** 查询 HRM 操作日志分页 */
export function getHrmOperateLogPage(params: HrmOperateLogPageReqVO) {
  return http.get<PageResult<HrmOperateLogRespVO>>('/hrm/operate-log/page', params)
}
