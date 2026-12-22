import { isH5 } from '@uni-helper/uni-env'

import { http } from '@/http/http'
import { useTokenStore } from '@/store/token'
import { buildApiDownloadUrl, buildDownloadHeader, downloadApiFile, downloadBlobH5 } from '@/utils/download'

/** 会话工作空间里的文件或目录 */
export interface AiSessionWorkspaceFileRespVO {
  path: string // 相对会话工作目录的路径，以 / 分隔
  directory: boolean // 是否目录
  size?: number // 文件大小，单位：字节；目录为空
  updateTime?: Date // 最后修改时间
}

/** AI 会话工作空间 Response VO：会话在沙箱里的工作目录 */
export interface AiSessionWorkspaceRespVO {
  available: boolean // 会话是否已有工作目录
  writable: boolean // 是否可以上传
  reason?: string // 不可用的原因
  backendType?: number // 执行后端，参见 AiSandboxBackendTypeEnum 枚举
  workingDirectory?: string // 工具看到的会话工作目录
  files: AiSessionWorkspaceFileRespVO[] // 文件与目录，按路径排序
}

/** AI 会话工作空间上传 Request VO */
export interface AiSessionWorkspaceUploadReqVO {
  sessionId: number // 会话编号
  directory?: string // 目标目录；为空表示工作目录根
  unzip?: boolean // 是否把 ZIP 解压到目标目录
  filePath: string // 本地文件路径
}

/** AI 会话工作空间删除 Request VO */
export interface AiSessionWorkspaceDeleteReqVO {
  sessionId: number // 会话编号
  paths: string[] // 要删除的文件、目录路径
}

/** AI 会话工作空间打包下载 Request VO */
export interface AiSessionWorkspaceDownloadZipReqVO {
  sessionId: number // 会话编号
  paths?: string[] // 要打包的文件、目录路径；为空时打包全部
}

/** 查询【我的】会话的工作空间 */
export function getSessionWorkspaceMy(sessionId: number) {
  return http.get<AiSessionWorkspaceRespVO>('/ai/session/workspace/get-my', { sessionId })
}

/** 上传文件到【我的】会话的工作空间：同名文件覆盖；unzip 为 true 时把 ZIP 解压到目标目录。传相对路径，由全局拦截器拼接地址（H5 走代理前缀）并携带令牌、租户请求头 */
export async function uploadSessionWorkspaceFileMy(data: AiSessionWorkspaceUploadReqVO) {
  await useTokenStore().tryGetValidToken() // 上传不走 http 的 401 重放，访问令牌过期时先刷新
  return new Promise<boolean>((resolve, reject) => {
    uni.uploadFile({
      url: '/ai/session/workspace/upload-my',
      filePath: data.filePath,
      name: 'file',
      header: { Accept: '*/*' },
      formData: {
        sessionId: String(data.sessionId),
        directory: data.directory || '',
        unzip: String(!!data.unzip),
      },
      success: (res) => {
        // 业务错误以 JSON 返回 code、msg；非 JSON 响应（如网关错误页）按上传失败处理
        let result: { code?: number, msg?: string, data?: boolean } | undefined
        try {
          result = typeof res.data === 'string' ? JSON.parse(res.data) : res.data
        } catch {
          reject(new Error('上传失败'))
          return
        }
        if (res.statusCode === 200 && result?.code === 0) {
          resolve(!!result.data)
          return
        }
        reject(new Error(result?.msg || '上传失败'))
      },
      fail: () => reject(new Error('上传失败，请检查网络')),
    })
  })
}

/** 删除【我的】会话工作空间里的文件、目录 */
export function deleteSessionWorkspaceFileListMy(data: AiSessionWorkspaceDeleteReqVO) {
  return http.delete<boolean>('/ai/session/workspace/delete-my', data)
}

/** 清空【我的】会话的工作空间 */
export function clearSessionWorkspaceMy(sessionId: number) {
  return http.delete<boolean>(`/ai/session/workspace/clear-my?sessionId=${sessionId}`)
}

/** 下载【我的】会话工作空间里的一个文件；非 H5 端下载后直接打开预览 */
export function downloadSessionWorkspaceFileMy(sessionId: number, path: string, fileName?: string) {
  return downloadApiFile('/ai/session/workspace/download-my', { sessionId, path }, fileName || path.split('/').pop())
}

/** 打包下载【我的】会话工作空间里的文件、目录；路径为空时打包全部。ZIP 只能在 H5 端保存 */
export async function downloadSessionWorkspaceZipMy(data: AiSessionWorkspaceDownloadZipReqVO, fileName = 'workspace.zip') {
  if (!isH5) {
    throw new Error('请在浏览器中打包下载')
  }
  const header = await buildDownloadHeader()
  const response = await fetch(buildApiDownloadUrl('/ai/session/workspace/download-zip-my'), {
    method: 'POST',
    headers: { ...header, 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!response.ok) {
    throw new Error('下载失败')
  }
  const blob = await response.blob()
  // 业务错误以 HTTP 200 加 JSON 返回，不能当作文件保存
  if (response.headers.get('content-type')?.toLowerCase().includes('application/json')) {
    let message = '下载失败'
    try {
      message = JSON.parse(await blob.text())?.msg || message
    } catch {
      throw new Error(message)
    }
    throw new Error(message)
  }
  await downloadBlobH5(blob, fileName)
}
