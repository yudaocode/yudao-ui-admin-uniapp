import type { AjReportCopyReqVO, AjReportPageReqVO, AjReportRespVO, AjReportSaveReqVO } from '../report'
import type { PageResult } from '@/http/types'

import { http } from '@/http/http'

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
