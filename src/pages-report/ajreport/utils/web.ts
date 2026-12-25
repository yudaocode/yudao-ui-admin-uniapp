import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { isApp, isH5 } from '@uni-helper/uni-env'

import { AJ_DOCUMENT_TYPES } from '@/utils/constants'
import { isPositiveId } from '@/utils/id'
import { openUrl } from '@/utils/url'

/**
 * 管理后台（PC）的 AJ 查看页、设计器入口
 *
 * 大屏、打印模板的查看及各类设计器依赖浏览器 DOM 运行时（ECharts 组件、HiPrint、Univer），移动端不能原生渲染，
 * 改为在浏览器中打开管理后台对应页面：地址只由受信部署配置 VITE_ADMIN_WEB_BASEURL、固定页面路径和报表标识拼成，
 * 不接收任意地址，也不携带移动端的登录令牌；未登录时在管理后台内继续登录
 */

/** 管理后台地址：只接受不带查询串、锚点的 http(s) 绝对地址，未配置或不合法时返回空 */
export function getAdminWebBaseUrl(): string {
  const baseUrl = (import.meta.env.VITE_ADMIN_WEB_BASEURL || '').trim()
  return /^https?:\/\/[^/?#\s]+(?:\/[^?#\s]*)?$/i.test(baseUrl) ? baseUrl.replace(/\/+$/, '') : ''
}

/** 拼管理后台页面地址：路径固定，未配置管理后台地址时返回空 */
function buildAdminUrl(path: string, query: string) {
  const baseUrl = getAdminWebBaseUrl()
  return baseUrl ? `${baseUrl}${path}?${query}` : ''
}

/** 大屏查看页、设计器地址：按报表编码打开，与 Vue3 静态路由一致 */
export function buildDashboardUrl(page: 'viewer' | 'designer', reportCode: string): string {
  return buildAdminUrl(`/report/aj/dashboard/${page}`, `reportCode=${encodeURIComponent(reportCode)}`)
}

/** 打印模板查看页、设计器地址：按模板编号打开，编号无效时返回空 */
export function buildPrintUrl(page: 'viewer' | 'designer', id: number): string {
  return isPositiveId(id) ? buildAdminUrl(`/report/aj/print/${page}`, `id=${id}`) : ''
}

/** 数据报表设计器地址：按类型、报表编码打开；只接受 Excel、Word、PDF */
export function buildDocumentDesignerUrl(reportType: string, reportCode: string): string {
  if (!AJ_DOCUMENT_TYPES.includes(reportType)) {
    return ''
  }
  return buildAdminUrl(`/report/aj/document/${reportType}/designer`, `reportCode=${encodeURIComponent(reportCode)}`)
}

/** 分享链接：管理后台的匿名分享页，路径同后端 AjShareServiceImpl.SHARE_LINK_PATH，只用分享编码拼接 */
export function buildShareLinkUrl(shareCode: string): string {
  const baseUrl = getAdminWebBaseUrl()
  return baseUrl && shareCode ? `${baseUrl}/report/aj/share-link/${encodeURIComponent(shareCode)}` : ''
}

/** 打开管理后台页面的实际动作描述：与 openUrl 的平台行为一致（H5 新窗口、App 系统浏览器、小程序复制链接） */
export function getAdminWebActionText(pageName: string): string {
  if (isH5) {
    return `将在新窗口打开管理后台的${pageName}`
  }
  if (isApp) {
    return `将在系统浏览器中打开管理后台的${pageName}`
  }
  return `小程序内不能直接打开，将复制管理后台${pageName}的链接，请粘贴到浏览器中打开`
}

/**
 * 管理后台入口：未配置地址时说明原因，确认后按平台打开（H5 新窗口、App 系统浏览器、小程序复制链接）
 *
 * @param dialog 页面已有的弹框实例：useDialog 在同一组件里多次调用时，只有最后一次的实例会被全局 wd-dialog 展示，页面自己也用弹框时须传入同一个
 */
export function useAdminWeb(dialog: ReturnType<typeof useDialog> = useDialog()) {
  /**
   * @param url 由 build* 方法拼出的地址，空表示未配置管理后台地址
   * @param pageName 页面名称，如「大屏查看页」
   * @param reason 移动端不能原生打开的原因
   * @param anonymous 是否为匿名页面（分享页），不需要登录管理后台
   */
  async function openAdminWeb(url: string, pageName: string, reason: string, anonymous = false) {
    if (!url) {
      dialog.alert({
        title: '暂不能在移动端打开',
        msg: `${reason}，当前未配置管理后台地址（VITE_ADMIN_WEB_BASEURL）。请联系管理员配置，或在电脑端管理后台操作。`,
      })
      return
    }
    try {
      await dialog.confirm({
        title: '在浏览器中打开',
        msg: `${reason}，${getAdminWebActionText(pageName)}${anonymous ? '。' : '；未登录管理后台时需要先登录。'}`,
      })
    } catch {
      return
    }
    openUrl(url)
  }

  return {
    openAdminWeb,
  }
}
