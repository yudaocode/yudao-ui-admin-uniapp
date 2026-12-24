export const MOBILE_REGEX = /^1(?:[38]\d|4[014-9]|5[0-35-9]|6[25-7]|7[0-8]|9[0-35-9])\d{8}$/ // 手机号正则表达式（中国大陆 11 位，不带区号前缀）

export const EMAIL_REGEX = /^[\w!#$%&'*+/=?^`{|}~-]+(?:\.[\w!#$%&'*+/=?^`{|}~-]+)*@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i // 邮箱正则表达式

const IP_REGEX = /^(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)(?:\.(?:25[0-5]|2[0-4]\d|1\d{2}|[1-9]?\d)){3}$/ // IP 地址正则表达式（IPv4，每段 0-255）

export const MAC_REGEX = /^(?:[0-9a-f]{2}(?::[0-9a-f]{2}){5}|[0-9a-f]{2}(?:-[0-9a-f]{2}){5})$/i // MAC 地址正则表达式（6 组十六进制，分隔符统一为冒号或连字符）

export const HTTP_URL_REGEX = /^https?:\/\/\S+$/i // HTTP / HTTPS 地址正则表达式（仅校验协议前缀且不含空白）

/**
 * 判断字符串是否为空白（null、undefined、空字符串或仅包含空白字符）
 *
 * @param value 值
 * @returns 是否为空白
 */
export function isBlank(value?: null | string): boolean {
  return !value || value.trim().length === 0
}

/**
 * 验证是否为手机号码（中国）
 *
 * @param value 值
 * @returns 是否为手机号码（中国）
 */
export function isMobile(value?: null | string): boolean {
  if (!value) {
    return false
  }
  return MOBILE_REGEX.test(value)
}

/**
 * 验证是否为邮箱
 *
 * @param value 值
 * @returns 是否为邮箱
 */
export function isEmail(value?: null | string): boolean {
  if (!value) {
    return false
  }
  return EMAIL_REGEX.test(value)
}

/**
 * 验证是否为 IP 地址（IPv4）
 *
 * @param value 值
 * @returns 是否为 IP 地址
 */
export function isIp(value?: null | string): boolean {
  if (!value) {
    return false
  }
  return IP_REGEX.test(value)
}

/** 校验服务器主机名或 IP，不包含协议、路径和端口 */
export function isServerHost(value?: null | string): boolean {
  if (!value || value.length > 253) {
    return false
  }
  if (value.includes(':')) {
    let address = value
    if (address.includes('.')) {
      const index = address.lastIndexOf(':')
      if (!IP_REGEX.test(address.slice(index + 1))) {
        return false
      }
      address = `${address.slice(0, index + 1)}0:0`
    }
    const parts = address.split('::')
    if (parts.length > 2 || !parts.every(part => part === '' || /^[\da-f]{1,4}(?::[\da-f]{1,4})*$/i.test(part))) {
      return false
    }
    const count = parts.reduce((total, part) => total + (part ? part.split(':').length : 0), 0)
    return parts.length === 2 ? count < 8 : count === 8
  }
  if (/^\d+(?:\.\d+){3}$/.test(value)) {
    return IP_REGEX.test(value)
  }
  return /^[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)*\.?$/i.test(value)
}
