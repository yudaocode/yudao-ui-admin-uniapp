import type {
  AuthLoginRespVO,
  AuthPermissionInfoRespVO,
} from './types/login'
import type { TenantRespVO } from '@/api/system/tenant'
import { http } from '@/http/http'

export const AUTH_THIRD_LOGIN_NOT_BIND_CODE = 1002000005 // 三方账号尚未绑定

/**
 * 登录表单
 */
export interface ILoginForm {
  type: 'username' | 'register' | 'sms'
  username?: string
  password?: string
  nickname?: string
  captchaVerification?: string
  mobile?: string
  code?: string
  socialType?: number
  socialCode?: string
  socialState?: string
}

/** 社交登录请求 */
export interface AuthSocialLoginReqVO {
  type: number
  code: string
  state: string
}

/** 账号密码登录 Request VO */
export interface AuthLoginReqVO {
  password?: string
  username?: string
  captchaVerification?: string
  // 绑定社交登录时，需要传递如下参数
  socialType?: number
  socialCode?: string
  socialState?: string
}

/** 注册 Request VO */
export interface AuthRegisterReqVO {
  username: string
  password: string
  captchaVerification: string
}

/** 短信登录 Request VO */
export interface AuthSmsLoginReqVO {
  mobile: string
  code: string
}

/** 发送短信验证码 Request VO */
export interface AuthSmsSendReqVO {
  mobile: string
  scene: number
}

/** 重置密码 Request VO */
export interface AuthResetPasswordReqVO {
  mobile: string
  code: string
  password: string
}

/** 行为验证码请求，滑块、点选共用 */
export interface CaptchaReqVO {
  captchaType: string // 验证码类型：blockPuzzle 滑块，clickWord 点选
  pointJson?: string // 坐标 JSON，有密钥时为 AES 加密串；仅校验时传
  token?: string // 获取验证码时返回的令牌；仅校验时传
}

/** 行为验证码响应，AJ-Captcha 的 ResponseModel，不经过 CommonResult 包装 */
export interface CaptchaResult {
  repCode: string // 响应码，0000 表示成功
  repMsg: string | null // 响应信息，失败时为原因
  repData: {
    originalImageBase64: string | null // 底图 Base64
    jigsawImageBase64: string | null // 滑块图 Base64，仅滑块
    wordList: string[] | null // 依次点击的文字，仅点选
    secretKey: string | null // 坐标加密密钥，未开启加密时为空
    token: string | null // 验证码令牌
    result: boolean // 校验结果
    captchaVerification: string | null // 二次校验参数
  } | null // 验证码数据，失败时为空
  success: boolean // 是否成功
}

/** 获取验证码 */
export function getCode(data: CaptchaReqVO) {
  return http.post<CaptchaResult>('/system/captcha/get', data, null, null, { original: true })
}

/** 校验验证码 */
export function checkCaptcha(data: CaptchaReqVO) {
  return http.post<CaptchaResult>('/system/captcha/check', data, null, null, { original: true })
}

/** 使用账号密码登录 */
export function login(data: AuthLoginReqVO) {
  return http.post<AuthLoginRespVO>('/system/auth/login', data)
}

/** 注册用户 */
export function register(data: AuthRegisterReqVO) {
  return http.post<AuthLoginRespVO>('/system/auth/register', data)
}

/** 短信登录 */
export function smsLogin(data: AuthSmsLoginReqVO) {
  return http.post<AuthLoginRespVO>('/system/auth/sms-login', data)
}

/** 发送短信验证码 */
export function sendSmsCode(data: AuthSmsSendReqVO) {
  return http.post<boolean>('/system/auth/send-sms-code', data)
}

/** 查询租户精简列表 */
export function getTenantSimpleList() {
  return http.get<TenantRespVO[]>('/system/tenant/simple-list')
}

/** 根据租户域名获取租户信息 */
export function getTenantByWebsite(website: string) {
  return http.get<TenantRespVO | null>(`/system/tenant/get-by-website?website=${website}`)
}

/** 通过短信重置密码 */
export function smsResetPassword(data: AuthResetPasswordReqVO) {
  return http.post<boolean>('/system/auth/reset-password', data)
}

/** 刷新token */
export function refreshToken(refreshToken: string) {
  return http.post<AuthLoginRespVO>(`/system/auth/refresh-token?refreshToken=${refreshToken}`)
}

/** 查询登录用户的权限信息 */
export function getAuthPermissionInfo() {
  return http.get<AuthPermissionInfoRespVO | null>('/system/auth/get-permission-info')
}

/** 退出登录 */
export function logout() {
  return http.post<boolean>('/system/auth/logout')
}

/** 社交授权的跳转 */
export function socialAuthRedirect(type: number, redirectUri: string) {
  return http.get<string>('/system/auth/social-auth-redirect', { type, redirectUri })
}

/** 社交快捷登录 */
export function socialLogin(data: AuthSocialLoginReqVO) {
  return http.post<AuthLoginRespVO>('/system/auth/social-login', data, undefined, undefined, {
    hideErrorToast: true,
  })
}

/** 手机确认电脑端扫码登录，用户身份由当前登录态决定 */
export function confirmQrcode(qrcodeId: string) {
  return http.post<boolean>('/system/auth/confirm-qrcode', { qrcodeId })
}
