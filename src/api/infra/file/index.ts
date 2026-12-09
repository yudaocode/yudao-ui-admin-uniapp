import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { useTokenStore } from '@/store/token'
import { useUserStore } from '@/store/user'
import { getEnvBaseUrl } from '@/utils'

/** 文件分页 Request VO */
export interface FilePageReqVO extends PageParam {
  path?: string // 文件路径，模糊匹配
  type?: string // 文件类型，模糊匹配
  createTime?: string[] // 创建时间
}

/** 文件创建 Request VO */
export interface FileCreateReqVO {
  configId: number // 文件配置编号
  path: string // 文件路径
  name: string // 原文件名
  url: string // 文件 URL
  type?: string // 文件 MIME 类型
  size?: number // 文件大小
}

/** 文件 Response VO */
export interface FileRespVO {
  id: number // 文件编号
  configId: number // 配置编号
  path: string // 文件路径
  name: string // 原文件名
  url: string // 文件 URL
  type?: string // 文件 MIME 类型
  size: number // 文件大小
  createTime: Date // 创建时间
}

/** 文件预签名地址 Response VO */
export interface FilePresignedUrlRespVO {
  configId: number // 文件配置编号
  uploadUrl: string // 文件上传 URL
  url: string // 文件 URL
  path: string // 文件路径
}

/** 查询文件预签名地址 */
export function getFilePresignedUrl(name: string, directory?: string) {
  return http.get<FilePresignedUrlRespVO>('/infra/file/presigned-url', { name, directory })
}

/** 新增文件 */
export function createFile(data: FileCreateReqVO) {
  return http.post<number>('/infra/file/create', data)
}

/** 查询文件分页 */
export function getFilePage(params: FilePageReqVO) {
  return http.get<PageResult<FileRespVO>>('/infra/file/page', params)
}

/** 查询文件 */
export function getFile(id: number) {
  return http.get<FileRespVO>(`/infra/file/get?id=${id}`)
}

/** 删除文件 */
export function deleteFile(id: number) {
  return http.delete<boolean>(`/infra/file/delete?id=${id}`)
}

/**
 * 上传文件到后端
 *
 * @param filePath 本地文件路径
 * @param directory 目录（可选）
 * @returns 文件访问 URL
 */
export async function uploadFile(
  filePath: string,
  directory?: string,
  onProgress?: (progress: number) => void,
): Promise<string> {
  const userStore = useUserStore()
  const token = await useTokenStore().tryGetValidToken()
  return new Promise((resolve, reject) => {
    const task = uni.uploadFile({
      url: `${getEnvBaseUrl()}/infra/file/upload`,
      filePath,
      name: 'file',
      header: {
        'Accept': '*/*',
        'tenant-id': userStore.tenantId,
        'Authorization': `Bearer ${token}`,
      },
      formData: directory ? { directory } : undefined,
      success: (res) => {
        try {
          if (res.statusCode === 200) {
            const result = JSON.parse(res.data)
            if (result.code === 0) {
              resolve(result.data)
            } else {
              reject(new Error(result.msg || '上传失败'))
            }
          } else {
            reject(new Error('上传失败'))
          }
        } catch (error) {
          reject(error)
        }
      },
      fail: (err) => {
        console.error('上传失败：', err)
        reject(err)
      },
    })
    task.onProgressUpdate?.(event => onProgress?.(event.progress))
  })
}
