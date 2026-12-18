import type { AjDocumentFile } from '@/api/report/ajreport/document'
import { isApp, isH5 } from '@uni-helper/uni-env'

import { AJ_LOCAL_FILE_PREFIX, buildLocalFileName } from '@/api/report/ajreport/document'

const MIME_TYPES: Record<string, string> = { // 文件扩展名对应的 MIME
  pdf: 'application/pdf',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
}
const LOCAL_FILE_KEEP_MS = 24 * 60 * 60 * 1000 // 本地临时文件保留时长：只回收更早的，避免删到正在查看的文件

let h5PreviewUrl = '' // H5 当前打开的 PDF 地址：新窗口阅读、下载、刷新都依赖它，下次打开新 PDF 时才回收

/** H5 打开：PDF 交给浏览器新窗口查看；被拦截或其他类型时按文件下载 */
function openFileH5(file: AjDocumentFile, fileName: string) {
  const objectUrl = URL.createObjectURL(new Blob([file.data!], { type: MIME_TYPES[file.ext] }))
  const opened = file.ext === 'pdf' ? window.open(objectUrl, '_blank') : null
  if (opened) {
    if (h5PreviewUrl) {
      URL.revokeObjectURL(h5PreviewUrl)
    }
    h5PreviewUrl = objectUrl
    return
  }
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  link.style.display = 'none'
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => URL.revokeObjectURL(objectUrl), 60 * 1000) // 下载已开始，稍后回收
}

/** 小程序用户目录：uni 代理到 wx.env.USER_DATA_PATH */
function getMpUserDataPath() {
  return (uni as any).env?.USER_DATA_PATH as string | undefined
}

/** 小程序：首次打开时把内存文件写入用户目录，之后复用同一路径 */
function writeFileMp(file: AjDocumentFile, baseName: string) {
  return new Promise<string>((resolve, reject) => {
    const userDataPath = getMpUserDataPath()
    if (!uni.getFileSystemManager || !userDataPath || !file.data) {
      reject(new Error('当前端不支持打开报表文件，请在 H5、App 或微信小程序中查看'))
      return
    }
    const filePath = `${userDataPath}/${buildLocalFileName(baseName, file.ext)}`
    uni.getFileSystemManager().writeFile({
      filePath,
      data: file.data,
      success: () => resolve(filePath),
      fail: () => reject(new Error('报表文件保存失败')),
    })
  })
}

/** 用系统文档能力打开本地文件 */
function openDocument(filePath: string, ext: string) {
  return new Promise<void>((resolve, reject) => {
    uni.openDocument({
      filePath,
      fileType: ext,
      showMenu: true,
      success: () => resolve(),
      fail: () => reject(new Error('报表文件打开失败')),
    })
  })
}

/**
 * 打开报表文件：H5 用浏览器打开 PDF、下载 Office 文件；App 打开原生下载器写好的文件；
 * 小程序首次打开时写入用户目录，再用系统文档能力打开
 *
 * H5 需要在点击回调内调用，浏览器会拦截非用户触发的新窗口
 */
export async function openReportFile(file: AjDocumentFile, baseName: string) {
  if (isH5) {
    openFileH5(file, file.fileName || `${baseName}.${file.ext}`)
    return
  }
  if (!file.filePath) {
    file.filePath = await writeFileMp(file, baseName)
    file.data = undefined // 已落盘，释放内存
  }
  await openDocument(file.filePath, file.ext)
}

/** 是否超过保留时长的 AJ 临时文件：文件名为「前缀 + 时间戳 + 名称」 */
function isExpiredLocalFile(name: string, now: number) {
  if (!name.startsWith(AJ_LOCAL_FILE_PREFIX)) {
    return false
  }
  const time = Number(name.slice(AJ_LOCAL_FILE_PREFIX.length).split('-')[0])
  return Number.isFinite(time) && time > 0 && now - time > LOCAL_FILE_KEEP_MS
}

/** 回收过期的 AJ 临时文件：只处理带 AJ 前缀且超过保留时长的文件，失败忽略 */
export function cleanExpiredReportFiles() {
  const now = Date.now()
  if (isApp) {
    plus.io.resolveLocalFileSystemURL('_doc/', (dir: any) => {
      dir.createReader().readEntries((entries: any[]) => {
        entries.filter(entry => entry.isFile && isExpiredLocalFile(entry.name, now))
          .forEach(entry => entry.remove(() => {}, () => {}))
      }, () => {})
    }, () => {})
    return
  }
  const userDataPath = getMpUserDataPath()
  if (isH5 || !uni.getFileSystemManager || !userDataPath) {
    return
  }
  const fs = uni.getFileSystemManager()
  fs.readdir({
    dirPath: userDataPath,
    success: ({ files }) => {
      files.filter(name => isExpiredLocalFile(name, now))
        .forEach(name => fs.unlink({ filePath: `${userDataPath}/${name}`, fail: () => {} }))
    },
  })
}
