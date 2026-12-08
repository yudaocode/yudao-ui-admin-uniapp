import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 登录日志分页列表 Request VO */
export interface LoginLogPageReqVO extends PageParam {
  userIp?: string // 用户 IP，模拟匹配
  username?: string // 用户账号，模拟匹配
  status?: boolean // 操作状态
  createTime?: string[] // 登录时间
}

/** 登录日志 Response VO */
export interface LoginLogRespVO {
  id: number // 日志编号
  logType: number // 日志类型，参见 LoginLogTypeEnum 枚举类
  userId?: number // 用户编号
  userType: number // 用户类型，参见 UserTypeEnum 枚举
  traceId?: string // 链路追踪编号
  username: string // 用户账号
  result: number // 登录结果，参见 LoginResultEnum 枚举类
  userIp: string // 用户 IP
  userAgent?: string // 浏览器 UserAgent
  createTime: Date // 登录时间
}

/** 获取登录日志分页列表 */
export function getLoginLogPage(params: LoginLogPageReqVO) {
  return http.get<PageResult<LoginLogRespVO>>('/system/login-log/page', params)
}

/** 获取登录日志详情 */
export function getLoginLog(id: number) {
  return http.get<LoginLogRespVO>(`/system/login-log/get?id=${id}`)
}
