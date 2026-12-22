/** File Viewer 完整版（@file-viewer/web-full）按需加载器，仅 H5 使用；文件由浏览器直接下载并在本地解析 */

const ASSET_BASE_URL = 'https://cdn.jsdelivr.net/npm/@file-viewer/web-full@3.3.3/dist/' // 固定版本，升级时同步更新 SRI
const ENTRY_SCRIPT_NAME = 'flyfish-file-viewer-web-full.iife.js' // 入口文件名
const ENTRY_INTEGRITY = 'sha384-m4RvnJg4r+v+TQ/neanrIEYG8l7k0UvHaKZEWAqlRECUc1FeyuejpmO7aQhDYKxm' // 入口脚本 SRI

/** 挂载、加载参数中用到的字段 */
interface FileViewerMountOptions {
  url?: string
  filename?: string
  type?: string // 扩展名，不是 MIME
  options?: {
    theme?: 'light' | 'dark' | 'system'
    locale?: string
    toolbar?: { theme?: boolean, search?: boolean, download?: boolean }
  }
}

/** viewer 控制器中用到的方法 */
export interface FileViewerController {
  load: (options: FileViewerMountOptions) => Promise<void>
  destroy: () => void // 取消进行中的请求，并释放文档和 worker
}

/** 入口脚本暴露的全局对象中用到的方法 */
interface FileViewerEngine {
  mountViewer: (container: HTMLElement, options?: FileViewerMountOptions) => FileViewerController
  setDefaultFullAssetBaseUrl: (url: string) => void
}

let enginePromise: Promise<FileViewerEngine> | undefined // 引擎只加载一次，失败后清空以便重试

/** 注入入口脚本 */
function injectEntryScript() {
  return new Promise<FileViewerEngine>((resolve, reject) => {
    const script = document.createElement('script')
    script.src = `${ASSET_BASE_URL}${ENTRY_SCRIPT_NAME}`
    script.integrity = ENTRY_INTEGRITY
    script.crossOrigin = 'anonymous'
    script.onload = () => {
      const engine = (window as Window & { FlyfishFileViewerWebFull?: FileViewerEngine }).FlyfishFileViewerWebFull
      if (!engine) {
        reject(new Error('预览组件加载失败'))
        return
      }
      // 各格式的渲染器、worker 从同一目录按需加载
      engine.setDefaultFullAssetBaseUrl(ASSET_BASE_URL)
      resolve(engine)
    }
    script.onerror = () => {
      script.remove()
      reject(new Error('预览组件加载失败'))
    }
    document.head.appendChild(script)
  })
}

/** 加载预览引擎 */
export function loadFileViewerEngine() {
  if (!enginePromise) {
    enginePromise = injectEntryScript().catch((error) => {
      enginePromise = undefined
      throw error
    })
  }
  return enginePromise
}
