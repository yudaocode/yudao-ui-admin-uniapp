/**
 * 文件上传工具
 *
 * 支持两种上传模式：
 * - server: 后端上传（默认）
 * - client: 前端直连上传（仅支持 S3 服务）
 *
 * 通过环境变量 VITE_UPLOAD_TYPE 配置
 */

import type { FileCreateReqVO, FilePresignedUrlRespVO } from '@/api/infra/file'
import type { CustomRequestOptions } from '@/http/types'
import { createFile, getFilePresignedUrl, uploadFile } from '@/api/infra/file'

/** 上传类型 */
export enum UploadType {
  /** 客户端直接上传（只支持 S3 服务） */
  CLIENT = 'client',
  /** 客户端发送到后端上传 */
  SERVER = 'server',
}

/**
 * 读取文件二进制内容（按路径，兼容 微信/App 文件系统 与 H5 blob）
 * @param filePath 文件路径 / blob URL
 * @returns 二进制内容；H5 下额外返回探测到的真实 MIME
 */
async function readFile(filePath: string): Promise<{ buffer: ArrayBuffer, mime?: string }> {
  // 微信小程序 / App：通过文件系统从路径读取
  if (uni.getFileSystemManager) {
    const buffer = uni.getFileSystemManager().readFileSync(filePath) as ArrayBuffer
    return {
      buffer,
    }
  }
  // H5：从 blob / 临时 URL 拉取二进制，并顺带拿到真实 MIME
  const response = await fetch(filePath)
  const blob = await response.blob()
  return { buffer: await blob.arrayBuffer(), mime: blob.type || undefined }
}

/**
 * 创建文件记录（异步）
 * @param presignedInfo 预签名信息
 * @param file 文件信息
 */
function createFileRecord(presignedInfo: FilePresignedUrlRespVO, file: { name: string, type?: string, size?: number }) {
  const fileVo: FileCreateReqVO = {
    configId: presignedInfo.configId,
    url: presignedInfo.url,
    path: presignedInfo.path,
    name: file.name,
    type: file.type,
    size: file.size,
  }
  createFile(fileVo).catch((err) => {
    console.error('创建文件记录失败:', err, fileVo)
  })
}

/**
 * 从文件路径上传文件（纯文件上传）
 * @param filePath 文件路径
 * @param directory 目录（可选）
 * @param fileType 显式指定的 MIME 类型（可选）
 * @param fileName 原始文件名（可选；H5 的 blob 路径不含文件名/扩展名时需传入，否则 S3 key 会丢扩展名）
 * @param onProgress 上传进度回调（可选，仅后端上传模式）
 * @returns 文件访问地址（两种上传模式相同）
 */
export async function uploadFileFromPath(
  filePath: string,
  directory?: string,
  fileType?: string,
  fileName?: string,
  onProgress?: (progress: number) => void,
): Promise<string> {
  // 优先用传入的原始文件名（H5 的 blob:xxx 路径推不出文件名/扩展名）
  const name = fileName || (filePath.includes('/') ? filePath.substring(filePath.lastIndexOf('/') + 1) : filePath)
  const uploadType = import.meta.env.VITE_UPLOAD_TYPE || UploadType.SERVER

  // 情况一：前端直连上传（仅 S3）
  if (uploadType === UploadType.CLIENT) {
    // 1.1 获取文件预签名地址
    const presignedInfo = await getFilePresignedUrl(name, directory)

    // 1.2 读取二进制内容（H5 可顺带拿到真实 MIME）
    const { buffer, mime } = await readFile(filePath)
    // Content-Type 优先级：显式传入 > H5 探测 > 文件后缀推断
    const contentType = fileType || mime || getMimeType(name)

    // 返回上传的 Promise
    return new Promise((resolve, reject) => {
      // 1.3 上传到 S3
      const options: CustomRequestOptions = {
        url: presignedInfo.uploadUrl,
        method: 'PUT',
        header: {
          'Content-Type': contentType,
        },
        data: buffer,
        isExternal: true,
        success: (res) => {
          // uni.request 对 HTTP 4xx/5xx 也会进 success，需显式判断状态码，否则会误判上传成功
          if (res.statusCode >= 200 && res.statusCode < 300) {
            // 1.4. 记录文件信息到后端（异步）
            createFileRecord(presignedInfo, { name, type: contentType, size: buffer.byteLength })
            // 1.5 返回文件访问 URL
            resolve(presignedInfo.url)
          } else {
            console.error('上传到S3失败:', res.statusCode, presignedInfo)
            reject(new Error(`上传失败（HTTP ${res.statusCode}）`))
          }
        },
        fail: (err) => {
          console.error('上传到S3失败:', err, presignedInfo)
          reject(err)
        },
      }
      uni.request(options)
    })
  } else {
    // 情况二：后端上传
    return uploadFile(filePath, directory, onProgress)
  }
}

const FILE_TYPE_ALIASES: Record<string, string[]> = {
  doc: ['docx'],
  ppt: ['pptx'],
  xls: ['xlsx'],
} // 旧版 Office 扩展名同时放行新版扩展名，如 doc 放行 docx

const MIME_SUBTYPE_EXTENSIONS: Record<string, string[]> = {
  'apng': ['apng', 'png'],
  'jpeg': ['jpeg', 'jpg'],
  'pjpeg': ['jpeg', 'jpg'],
  'svg+xml': ['svg'],
  'tiff': ['tif', 'tiff'],
  'x-icon': ['ico'],
} // 拿不到 MIME 时，MIME 子类型对应的扩展名

export const DEFAULT_IMAGE_EXTENSIONS = ['bmp', 'gif', 'jpeg', 'jpg', 'png', 'svg', 'webp'] // 默认图片扩展名：拿不到 MIME 时 image/* 按此匹配；图片上传的 accept 为空数组时也按此限制

/**
 * 判断文件是否为指定类型
 *
 * @param file 文件：name 为文件名或临时路径，type 为 MIME（小程序下可能只有 image、video、file 分类）
 * @param accepts 支持的文件类型：扩展名（pdf、.pdf）按后缀精确匹配，doc、xls、ppt 同时放行 docx、xlsx、pptx；
 *                MIME（application/pdf、image/*）按 MIME 匹配，拿不到 MIME 时按扩展名推断；空数组不限制
 * @returns 是否为指定类型；拿不到文件名和 MIME 时无法判断，返回 true，由服务端兜底
 */
export function checkFileType(file: { name?: string, type?: string }, accepts: string[]): boolean {
  if (!accepts || accepts.length === 0) {
    return true
  }
  const name = (file.name || '').toLowerCase()
  const fileName = name.slice(name.lastIndexOf('/') + 1)
  const ext = fileName.includes('.') ? fileName.slice(fileName.lastIndexOf('.') + 1) : ''
  const type = (file.type || '').toLowerCase()
  const mime = type.includes('/') ? type : ''
  if (!ext && !mime) {
    return true
  }
  return accepts.some((accept) => {
    const item = String(accept).trim().toLowerCase()
    if (!item) {
      return false
    }
    if (item.includes('/')) {
      if (mime) {
        return item.endsWith('/*') ? mime.startsWith(item.slice(0, -1)) : mime === item
      }
      const [major, subtype] = item.split('/')
      if (subtype === '*') {
        return major === 'image' && DEFAULT_IMAGE_EXTENSIONS.includes(ext)
      }
      return (MIME_SUBTYPE_EXTENSIONS[subtype] || [subtype]).includes(ext)
    }
    const extType = item.startsWith('.') ? item.slice(1) : item
    return !!ext && [extType, ...(FILE_TYPE_ALIASES[extType] || [])].includes(ext)
  })
}

/**
 * 获得上传数量上限
 *
 * @param maxNumber 最大数量：不传、非正数或 Infinity 不限制
 * @returns 数量上限；不限制时返回 undefined
 */
export function getUploadLimit(maxNumber?: number): number | undefined {
  return maxNumber && maxNumber > 0 && Number.isFinite(maxNumber) ? maxNumber : undefined
}

/**
 * 把 accept 转为选择器的扩展名过滤（带前导点，如 .pdf）
 *
 * @param accepts 支持的文件类型，写法同 checkFileType
 * @returns 扩展名列表；为空或含无法换算成扩展名的 MIME（如 application/*）时返回 undefined，即不过滤，由 checkFileType 拦截
 */
export function getAcceptExtensions(accepts: string[]): string[] | undefined {
  const extensions: string[] = []
  for (const accept of accepts || []) {
    const item = String(accept).trim().toLowerCase()
    if (!item) {
      continue
    }
    if (!item.includes('/')) {
      const ext = item.startsWith('.') ? item.slice(1) : item
      extensions.push(ext, ...(FILE_TYPE_ALIASES[ext] || []))
      continue
    }
    const [major, subtype = ''] = item.split('/')
    if (subtype === '*') {
      if (major !== 'image') {
        return undefined
      }
      extensions.push(...DEFAULT_IMAGE_EXTENSIONS)
    } else if (MIME_SUBTYPE_EXTENSIONS[subtype]) {
      extensions.push(...MIME_SUBTYPE_EXTENSIONS[subtype])
    } else if (/^[a-z0-9]+$/.test(subtype)) {
      extensions.push(subtype)
    } else {
      return undefined
    }
  }
  return extensions.length > 0 ? Array.from(new Set(extensions), ext => `.${ext}`) : undefined
}

/** 根据文件名获取 MIME 类型 */
function getMimeType(fileName: string): string {
  const ext = fileName.substring(fileName.lastIndexOf('.') + 1).toLowerCase()
  const mimeTypes: Record<string, string> = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    gif: 'image/gif',
    webp: 'image/webp',
    bmp: 'image/bmp',
    svg: 'image/svg+xml',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    pdf: 'application/pdf',
    doc: 'application/msword',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    xls: 'application/vnd.ms-excel',
    xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  }
  return mimeTypes[ext] || 'application/octet-stream'
}
