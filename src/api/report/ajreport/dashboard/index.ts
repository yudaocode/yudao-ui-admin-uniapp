import type { AjReportCopyReqVO, AjReportPageReqVO, AjReportRespVO, AjReportSaveReqVO } from '../report'
import type { PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 查询大屏分页 */
export function getDashboardPage(params: AjReportPageReqVO) {
  return http.get<PageResult<AjReportRespVO>>('/report/aj/dashboard/page', params)
}

/** 查询大屏：基本信息、可见范围、版本号，不含设计内容 */
export function getDashboard(id: number) {
  return http.get<AjReportRespVO | null>(`/report/aj/dashboard/get?id=${id}`)
}

/** 新增大屏 */
export function createDashboard(data: AjReportSaveReqVO) {
  return http.post<number>('/report/aj/dashboard/create', data)
}

/** 更新大屏：必须带详情返回的 version */
export function updateDashboard(data: AjReportSaveReqVO) {
  return http.put<boolean>('/report/aj/dashboard/update', data)
}

/** 删除大屏：同时删除设计内容，撤销全部分享 */
export function deleteDashboard(id: number) {
  return http.delete<boolean>(`/report/aj/dashboard/delete?id=${id}`)
}

/** 复制大屏：复制基本信息、可见范围和设计内容，不复制分享 */
export function copyDashboard(data: AjReportCopyReqVO) {
  return http.post<number>('/report/aj/dashboard/copy', data)
}
