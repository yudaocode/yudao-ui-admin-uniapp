/**
 * 在 uniapp 的 RequestOptions 和 IUniUploadFileOptions 基础上，添加自定义参数
 */
export type CustomRequestOptions = UniApp.RequestOptions & {
  query?: Record<string, any>
  /** 出错时是否隐藏错误提示 */
  hideErrorToast?: boolean
  /** 是否返回原始数据 add by panda 25.12.10 */
  original?: boolean
  /** 是否在业务码校验通过后返回完整响应数据 */
  returnRawResponse?: boolean
  /** 是否 API 加密 add by panda 25.12.24 */
  isEncrypt?: boolean
  /** 是否外部地址：外部地址不加令牌和租户标识；不传时，后端接口完整前缀之外的绝对地址按外部处理 */
  isExternal?: boolean
  /** 内部标记：刷新 token 后重试过，避免 401 无限刷新 */
  __isRefreshTokenRetry?: boolean
} & IUniUploadFileOptions // 添加uni.uploadFile参数类型

// 通用响应格式（兼容 msg + message 字段）
export type IResponse<T = any> = {
  code: number
  data: T
  message: string
  [key: string]: any // 允许额外属性
} | {
  code: number
  data: T
  msg: string
  [key: string]: any // 允许额外属性
}

/** 分页参数 */
export interface PageParam {
  pageNo?: number
  pageSize?: number
}

/** 分页结果 */
export interface PageResult<T> {
  list: T[]
  total: number
}
