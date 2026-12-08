import { http } from '@/http/http'

/** 签到规则创建 Request VO */
export interface MemberSignInConfigCreateReqVO {
  day: number // 签到第 x 天
  point: number // 奖励积分
  experience: number // 奖励经验
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 签到规则更新 Request VO */
export interface MemberSignInConfigUpdateReqVO {
  id: number // 规则自增主键
  day: number // 签到第 x 天
  point: number // 奖励积分
  experience: number // 奖励经验
  status: number // 状态，参见 CommonStatusEnum 枚举
}

/** 签到规则 Response VO */
export interface MemberSignInConfigRespVO {
  id: number // 自增主键
  day: number // 签到第 x 天
  point: number // 奖励积分
  experience: number // 奖励经验
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime?: string // 创建时间
}

/** 创建签到规则 */
export function createSignInConfig(data: MemberSignInConfigCreateReqVO) {
  return http.post<number>('/member/sign-in/config/create', data)
}

/** 更新签到规则 */
export function updateSignInConfig(data: MemberSignInConfigUpdateReqVO) {
  return http.put<boolean>('/member/sign-in/config/update', data)
}

/** 删除签到规则 */
export function deleteSignInConfig(id: number) {
  return http.delete<boolean>(`/member/sign-in/config/delete?id=${id}`)
}

/** 获得签到规则 */
export function getSignInConfig(id: number) {
  return http.get<MemberSignInConfigRespVO>(`/member/sign-in/config/get?id=${id}`)
}

/** 获得签到规则列表 */
export function getSignInConfigList() {
  return http.get<MemberSignInConfigRespVO[]>('/member/sign-in/config/list')
}
