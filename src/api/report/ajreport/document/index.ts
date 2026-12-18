import type { AjReportCopyReqVO, AjReportPageReqVO, AjReportRespVO, AjReportSaveReqVO } from '../report'
import type { PageResult } from '@/http/types'
import { isApp } from '@uni-helper/uni-env'

import { http } from '@/http/http'
import { useTokenStore } from '@/store/token'
import { buildApiDownloadUrl, buildDownloadHeader } from '@/utils/download'

const AJ_DATA_REQUEST_TIMEOUT = 60000 // 取数类请求超时：后端读超时、SQL 超时默认 30 秒，另有脚本转换时间
export const AJ_LOCAL_FILE_PREFIX = 'ajreport-' // 本地临时文件名前缀：只回收带此前缀的 AJ 自有文件

/** 数据报表预览、导出、打印 Request VO */
export interface AjDocumentPreviewReqVO {
  reportCode: string // 报表编码
  setParam?: string // 查询参数 JSON：{ 数据集编码: { 参数名: 值 } }；不传时按设计时的默认参数取数
  exportType?: string // 导出类型：Excel 报表导出必填，见 AJ_EXCEL_EXPORT_TYPE；Word、PDF 不传
}

/** 数据报表文件：导出、打印接口返回的文件流 */
export interface AjDocumentFile {
  fileName: string // 后端 Content-Disposition 中的文件名
  contentType: string // 文件类型
  size: number // 字节数
  ext: string // 本地文件扩展名
  data?: ArrayBuffer // H5、小程序：内存中的文件内容
  filePath?: string // App：原生下载器写入的本地路径；小程序：首次打开时写入的本地路径
}

/** 数据报表设计内容 Response VO（预览结果）：只取移动端用到的字段 */
export interface AjDocumentDesignRespVO {
  reportType?: string // 报表类型：excel、word、pdf
  setParam?: string // 本次实际使用的查询参数 JSON：{ 数据集编码: { 参数名: 值 } }
  content?: string // 填好数据的快照 JSON；Excel 的 custom.ajViewConfig 含查询参数的控件设置
}

/** 查询数据报表分页 */
export function getDocumentPage(params: AjReportPageReqVO) {
  return http.get<PageResult<AjReportRespVO>>('/report/aj/document/page', params)
}

/** 查询数据报表：基本信息、可见范围、版本号，不含设计内容 */
export function getDocument(id: number) {
  return http.get<AjReportRespVO>(`/report/aj/document/get?id=${id}`)
}

/** 新增数据报表 */
export function createDocument(data: AjReportSaveReqVO) {
  return http.post<number>('/report/aj/document/create', data)
}

/** 更新数据报表：必须带详情返回的 version */
export function updateDocument(data: AjReportSaveReqVO) {
  return http.put<boolean>('/report/aj/document/update', data)
}

/** 删除数据报表：同时删除设计内容，撤销全部分享 */
export function deleteDocument(id: number) {
  return http.delete<boolean>(`/report/aj/document/delete?id=${id}`)
}

/** 复制数据报表：复制基本信息、可见范围和设计内容，不复制分享 */
export function copyDocument(data: AjReportCopyReqVO) {
  return http.post<number>('/report/aj/document/copy', data)
}

/** 预览数据报表：移动端只用来读取已声明的查询参数及控件设置 */
export function previewDocument(data: AjDocumentPreviewReqVO) {
  return http.post<AjDocumentDesignRespVO>('/report/aj/document/preview', data, undefined, undefined, { timeout: AJ_DATA_REQUEST_TIMEOUT })
}

/** 导出数据报表：Excel 按 exportType 导出 xlsx / PDF / docx，Word 导出 docx，PDF 报表导出 PDF；ext 为期望的文件扩展名 */
export function exportDocument(data: AjDocumentPreviewReqVO, ext: string) {
  return postDocumentFile('/report/aj/document/export', data, ext)
}

/** 打印数据报表：目前只支持 Word 报表，返回排版后的 PDF */
export function printDocument(data: AjDocumentPreviewReqVO) {
  return postDocumentFile('/report/aj/document/print', data, 'pdf')
}

/** 本地临时文件名：前缀 + 时间戳 + 安全字符，便于按时间回收 */
export function buildLocalFileName(baseName: string, ext: string) {
  const safeName = baseName.replace(/\W+/g, '-').replace(/^-+|-+$/g, '').slice(0, 48) || 'report'
  return `${AJ_LOCAL_FILE_PREFIX}${Date.now()}-${safeName}.${ext}`
}

/** 业务错误：带后端业务码，便于识别登录失效 */
class AjFileError extends Error {
  code?: number
  constructor(message: string, code?: number) {
    super(message)
    this.code = code
  }
}

/** 请求文件流：后端成功时直接写文件，业务错误时返回 { code, msg } JSON；登录失效时走全局处理后重试一次 */
async function postDocumentFile(url: string, data: AjDocumentPreviewReqVO, ext: string): Promise<AjDocumentFile> {
  try {
    return await requestFile(url, data, ext)
  } catch (error) {
    if (!(error instanceof AjFileError) || error.code !== 401) {
      throw error
    }
    // 复用全局 http 的 401 处理：能刷新令牌时刷新，否则清理登录态并跳登录页
    await http.get<AjReportRespVO>('/report/aj/report/get-by-code', { code: data.reportCode })
    return await requestFile(url, data, ext)
  }
}

/** 按平台请求文件：App 用原生下载器直接落盘，H5、小程序取 ArrayBuffer */
async function requestFile(url: string, data: AjDocumentPreviewReqVO, ext: string) {
  await useTokenStore().tryGetValidToken() // 文件请求不走 http 的 401 重放，访问令牌过期时先刷新
  return isApp ? downloadFileApp(url, data, ext) : requestFileBuffer(url, data, ext)
}

/** H5、小程序：uni.request 取 ArrayBuffer，由全局拦截器补地址、令牌请求头和租户 */
function requestFileBuffer(url: string, data: AjDocumentPreviewReqVO, ext: string) {
  return new Promise<AjDocumentFile>((resolve, reject) => {
    uni.request({
      url,
      method: 'POST',
      data,
      responseType: 'arraybuffer',
      timeout: AJ_DATA_REQUEST_TIMEOUT,
      success: (res) => {
        const contentType = getHeader(res.header, 'content-type').toLowerCase()
        const buffer = res.data instanceof ArrayBuffer ? res.data : undefined
        if (res.statusCode !== 200 || isErrorContentType(contentType)) {
          reject(parseError(buffer ? decodeUtf8(buffer) : '', res.statusCode))
          return
        }
        if (!buffer || buffer.byteLength === 0) {
          reject(new AjFileError('报表文件为空'))
          return
        }
        resolve({
          fileName: parseFileName(getHeader(res.header, 'content-disposition')),
          contentType,
          size: buffer.byteLength,
          ext,
          data: buffer,
        })
      },
      fail: err => reject(new AjFileError(String(err?.errMsg || '').includes('timeout') ? '报表生成超时，请稍后重试' : '网络错误，换个网络试试')),
    })
  })
}

/**
 * App：plus.io 只能写字符串，改用 plus.downloader 发起 POST，由原生层把二进制写入 _doc 目录
 *
 * 令牌、租户只放请求头；请求体与 H5 相同的 JSON
 */
async function downloadFileApp(url: string, data: AjDocumentPreviewReqVO, ext: string) {
  const header = await buildDownloadHeader()
  return new Promise<AjDocumentFile>((resolve, reject) => {
    const task = plus.downloader.createDownload(buildApiDownloadUrl(url), {
      method: 'POST',
      data: JSON.stringify(data),
      filename: `_doc/${buildLocalFileName(data.reportCode, ext)}`,
      timeout: AJ_DATA_REQUEST_TIMEOUT / 1000,
      retry: 0, // 导出会记操作日志，不自动重发
    }, (download, status) => {
      const filePath = download.filename || ''
      const contentType = (download.getResponseHeader('Content-Type') || '').toLowerCase()
      if (status === 200 && filePath && !isErrorContentType(contentType)) {
        if (!download.downloadedSize) {
          removeAppFile(filePath)
          reject(new AjFileError('报表文件为空'))
          return
        }
        resolve({
          fileName: parseFileName(download.getResponseHeader('Content-Disposition') || ''),
          contentType,
          size: download.downloadedSize,
          ext,
          filePath,
        })
        return
      }
      if (status === 0) {
        if (filePath) {
          removeAppFile(filePath)
        }
        reject(new AjFileError('网络错误或报表生成超时，请稍后重试'))
        return
      }
      // 有状态码但没落盘（如网关直接返回 401）：按状态码提示，401 仍走登录失效处理
      if (!filePath) {
        reject(parseError('', status))
        return
      }
      // 业务错误：落盘的是 JSON，读出提示后删除
      readAppFileText(filePath)
        .then(text => reject(parseError(text, status)), () => reject(parseError('', status)))
        .finally(() => removeAppFile(filePath))
    })
    Object.entries({ ...header, 'Content-Type': 'application/json' }).forEach(([key, value]) => {
      task.setRequestHeader(key, String(value))
    })
    task.start()
  })
}

/** App：按 UTF-8 读取本地文件文本 */
function readAppFileText(filePath: string) {
  return new Promise<string>((resolve, reject) => {
    plus.io.resolveLocalFileSystemURL(filePath, (entry: any) => {
      entry.file((file: any) => {
        const reader = new plus.io.FileReader()
        reader.onloadend = (event: any) => resolve(String(event.target?.result || ''))
        reader.onerror = reject
        reader.readAsText(file, 'utf-8')
      }, reject)
    }, reject)
  })
}

/** App：删除本地文件，失败忽略 */
function removeAppFile(filePath: string) {
  plus.io.resolveLocalFileSystemURL(filePath, (entry: any) => entry.remove(() => {}, () => {}), () => {})
}

/** 读取响应头：不同端大小写不一致 */
function getHeader(header: Record<string, any> | undefined, name: string): string {
  if (!header) {
    return ''
  }
  const key = Object.keys(header).find(item => item.toLowerCase() === name)
  return key ? String(header[key]) : ''
}

/** 解析 Content-Disposition 中的文件名 */
function parseFileName(contentDisposition: string): string {
  const match = contentDisposition.match(/filename\*=UTF-8''([^;]+)/i) || contentDisposition.match(/filename="?([^";]+)"?/i)
  const value = match?.[1]?.trim()
  if (!value) {
    return ''
  }
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

/** 错误响应类型：后端业务错误为 JSON，网关、代理的错误页多为 HTML，都不能当报表文件 */
function isErrorContentType(contentType: string) {
  return contentType.includes('application/json') || contentType.includes('text/html')
}

/** 解析错误响应：后端统一返回 { code, msg }；网关可能只给 message 或 HTML，按 HTTP 状态码兜底 */
function parseError(text: string, statusCode: number): AjFileError {
  const fallbackCode = statusCode === 401 ? 401 : undefined
  try {
    const result = JSON.parse(text)
    if (result?.msg || result?.message) {
      return new AjFileError(result.msg || result.message, result.code ?? fallbackCode)
    }
  } catch {}
  return new AjFileError(statusCode === 200 ? '报表文件生成失败' : `报表文件生成失败（${statusCode}）`, fallbackCode)
}

/** UTF-8 字节解码：小程序没有 TextDecoder */
function decodeUtf8(buffer: ArrayBuffer): string {
  let encoded = ''
  new Uint8Array(buffer).forEach((byte) => {
    encoded += `%${byte.toString(16).padStart(2, '0')}`
  })
  try {
    return decodeURIComponent(encoded)
  } catch {
    return ''
  }
}
