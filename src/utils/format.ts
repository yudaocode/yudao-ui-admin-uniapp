import { CommonStatusEnum } from '@/utils/constants'
import { isEmptyValue } from './is'

/** 转换为可选字符串（空值回退 undefined） */
export function toOptionalString(value: unknown) {
  return isEmptyValue(value) ? undefined : String(value)
}

/** 格式化普通展示值：空值返回 fallback（默认留白） */
export function formatDisplayValue(value: unknown, fallback = ''): string {
  return isEmptyValue(value) ? fallback : String(value)
}

/** 格式化 JSON 展示；字符串若不是合法 JSON 则原样返回 */
export function formatJson(value: unknown, fallback = '', space = 2): string {
  if (value === undefined || value === null || value === '') {
    return fallback
  }
  try {
    const jsonValue = typeof value === 'string' ? JSON.parse(value) : value
    return JSON.stringify(jsonValue, null, space)
  } catch {
    return typeof value === 'string' ? value : fallback
  }
}

/** 转义 XML 文本 */
export function escapeXml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** 移除 HTML 标签并合并空白字符 */
export function stripHtmlTags(content: string) {
  return content
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/** 判断内容是否包含 HTML 标签（区分富文本与纯文本） */
export function isHtmlContent(content?: string) {
  return /<[a-z][\s\S]*>/i.test(content || '')
}

/** 判断是否为编辑器产出的富文本：要有闭合标签或 br、img 等空元素，比较符不算标签 */
export function isRichTextContent(content?: string) {
  return /<\/[a-z][\w-]*\s*>|<(?:br|hr|img|video|audio|iframe)\b[^<>]*>/i.test(content || '')
}

const UNSAFE_BLOCK_REGEX = /<(script|object|embed)\b[\s\S]*?<\/\1\s*>/gi // 连同内容一起剥离的可执行标签
const UNSAFE_TAG_REGEX = /<\/?(?:script|object|embed)\b[^>]*>/gi // 未闭合的可执行标签
/** 开始标签：标签名止于空白、/ 或 >，属性段从空白或 / 开始；属性值按引号整体匹配，值里的 > 不会截断标签 */
const START_TAG_REGEX = /<([a-z][^\s/>]*)((?:[\s/](?:"[^"]*"|'[^']*'|[^"'>])*)?)>/gi
const ATTR_REGEX = /([^\s"'<>/=]+)(\s*=\s*(?:"[^"]*"|'[^']*'|[^\s"'>]+))?/g // 标签内的单个属性：名称加可选的值
const URL_ATTRS = new Set(['action', 'background', 'formaction', 'href', 'poster', 'src', 'xlink:href']) // 会被当作地址加载或跳转的属性
const SAFE_DATA_URL_REGEX = /^data:image\/(?:bmp|gif|jpe?g|png|webp)[;,]/ // 允许内联展示的 data: 图片

/** 判断属性里的地址是否为脚本协议或非图片的 data: */
function isUnsafeUrl(value: string) {
  const decoded = value
    .replace(/&#x([0-9a-f]+);?/gi, (_, hex: string) => String.fromCharCode(Number.parseInt(hex, 16)))
    .replace(/&#(\d+);?/g, (_, dec: string) => String.fromCharCode(Number(dec)))
    .replace(/&colon;/gi, ':')
  // 浏览器解析协议时会忽略空白和控制字符
  const url = Array.from(decoded).filter(char => char.charCodeAt(0) > 32).join('').toLowerCase()
  if (url.startsWith('javascript:') || url.startsWith('vbscript:')) {
    return true
  }
  return url.startsWith('data:') && !SAFE_DATA_URL_REGEX.test(url)
}

/** 清理单个属性：去掉事件属性、srcdoc 和危险地址 */
function sanitizeAttr(attr: string, name: string, valuePart?: string) {
  const attrName = name.toLowerCase()
  if (attrName.startsWith('on') || attrName === 'srcdoc') {
    return ''
  }
  if (valuePart && URL_ATTRS.has(attrName)) {
    const value = valuePart.replace(/^\s*=\s*/, '').replace(/^(["'])([\s\S]*)\1$/, '$2')
    if (isUnsafeUrl(value)) {
      return ''
    }
  }
  return attr
}

/**
 * 富文本渲染前的轻量消毒：剥离 script、object、embed 标签，on* 事件属性（含不带引号的写法）、srcdoc，
 * 以及地址属性里的 javascript:、vbscript: 和非图片 data: 协议；style、class 等展示属性原样保留。
 * 这是黑名单式的兜底过滤，不能把外部内容当成可信 HTML。
 */
export function sanitizeRichText(content: string) {
  return content
    .replace(UNSAFE_BLOCK_REGEX, '')
    .replace(UNSAFE_TAG_REGEX, '')
    .replace(START_TAG_REGEX, (_, name: string, attrs: string) => `<${name}${attrs.replace(ATTR_REGEX, sanitizeAttr)}>`)
    // 引号不成对的残缺标签匹配不到上一步，再按属性兜底剥离事件属性
    .replace(/\son[a-z]+\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi, '')
}

/** 生成彩色标签的 custom-style 字符串（wd-tag 的 customStyle 只接受字符串，传对象会拼成 [object Object]） */
export function getColorTagStyle(color?: string) {
  return `background-color: ${color || '#909399'}; color: #fff;`
}

/** 构建带启停状态的选项：停用项置底并禁用，组内保持原顺序 */
export function buildStatusOptions<T extends { disabled?: boolean, status?: number }>(
  list: T[],
): (T & { disabled: boolean })[] {
  const options = list.map(item => ({
    ...item,
    disabled: Boolean(item.disabled) || item.status === CommonStatusEnum.DISABLE,
  }))
  return [
    ...options.filter(item => item.status !== CommonStatusEnum.DISABLE),
    ...options.filter(item => item.status === CommonStatusEnum.DISABLE),
  ]
}
