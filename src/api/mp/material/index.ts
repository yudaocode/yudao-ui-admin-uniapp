import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { useTokenStore } from '@/store/token'
import { useUserStore } from '@/store/user'
import { getEnvBaseUrl } from '@/utils'

const baseUrl = '/mp/material'

/** 管理后台 - 公众号素材的分页 Request VO */
export interface MpMaterialPageReqVO extends PageParam {
  accountId: number // 公众号账号的编号
  permanent?: boolean // 是否永久
  type?: string // 文件类型 参见 WxConsts.MediaFileType 枚举
}

/** 管理后台 - 公众号素材 Response VO */
export interface MpMaterialRespVO {
  id: number // 主键
  accountId: number // 公众号账号的编号
  appId: string // 公众号账号的 appId
  mediaId: string // 素材的 media_id
  type: string // 文件类型 参见 WxConsts.MediaFileType 枚举
  permanent: boolean // 是否永久 true - 永久；false - 临时
  url: string // 素材的 URL
  name?: string // 名字
  mpUrl?: string // 公众号文件 URL 只有【永久素材】使用
  title?: string // 视频素材的标题 只有【永久素材】使用
  introduction?: string // 视频素材的描述 只有【永久素材】使用
  createTime: Date // 创建时间
}

/** 管理后台 - 公众号素材上传临时 Request VO（file 为 multipart 文件，另行传递） */
export interface MpMaterialUploadTemporaryReqVO {
  accountId: number // 公众号账号的编号
  type: string // 文件类型 参见 WxConsts.MediaFileType 枚举
}

/** 管理后台 - 公众号素材上传永久 Request VO（file 为 multipart 文件，另行传递） */
export interface MpMaterialUploadPermanentReqVO {
  accountId: number // 公众号账号的编号
  type: string // 文件类型 参见 WxConsts.MediaFileType 枚举
  name?: string // 名字 如果 name 为空，则使用 file 文件名
  title?: string // 视频素材的标题 文件类型为 video 时，必填
  introduction?: string // 视频素材的描述 文件类型为 video 时，必填
}

/** 管理后台 - 公众号素材上传结果 Response VO */
export interface MpMaterialUploadRespVO {
  mediaId: string // 素材的 media_id
  url: string // 素材的 URL
}

/** 获取公众号素材分页 */
export function getMaterialPage(params: MpMaterialPageReqVO) {
  return http.get<PageResult<MpMaterialRespVO>>(`${baseUrl}/page`, params)
}

/** 删除公众号永久素材 */
export function deletePermanentMaterial(id: number) {
  return http.delete<boolean>(`${baseUrl}/delete-permanent?id=${id}`)
}

/** 上传公众号永久素材 */
export function uploadPermanentMaterial(
  filePath: string,
  data: MpMaterialUploadPermanentReqVO,
) {
  return doUploadMaterial('upload-permanent', filePath, data)
}

/** 上传公众号临时素材（自动回复 / 客服 / 菜单回复用临时素材） */
export function uploadTemporaryMaterial(
  filePath: string,
  data: MpMaterialUploadTemporaryReqVO,
) {
  return doUploadMaterial('upload-temporary', filePath, data)
}

/** 执行素材上传 */
async function doUploadMaterial(path: string, filePath: string, data: MpMaterialUploadTemporaryReqVO | MpMaterialUploadPermanentReqVO) {
  const tokenStore = useTokenStore()
  const userStore = useUserStore()
  const token = await tokenStore.tryGetValidToken()
  return new Promise<MpMaterialUploadRespVO>((resolve, reject) => {
    uni.uploadFile({
      url: getUploadUrl(path),
      filePath,
      name: 'file',
      header: {
        'Accept': '*/*',
        'Authorization': `Bearer ${token}`,
        'tenant-id': userStore.tenantId,
      },
      formData: data,
      success: (res) => {
        let result: any
        try {
          result = JSON.parse(res.data)
        } catch {
          reject(new Error('上传响应解析失败'))
          return
        }
        if (res.statusCode >= 200 && res.statusCode < 300 && (result.code === 0 || result.code === 200)) {
          resolve(result.data)
        } else {
          reject(result)
        }
      },
      fail: reject,
    })
  })
}

/** 获取素材上传地址 */
function getUploadUrl(path: string) {
  // #ifdef H5
  if (JSON.parse(import.meta.env.VITE_APP_PROXY_ENABLE)) {
    return `${import.meta.env.VITE_APP_PROXY_PREFIX}${baseUrl}/${path}`
  }
  // #endif
  return `${getEnvBaseUrl()}${baseUrl}/${path}`
}
