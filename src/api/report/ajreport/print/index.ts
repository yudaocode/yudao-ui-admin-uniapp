import type { AjReport, AjReportCopyReq } from '../report'
import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 打印模板 */
export interface AjPrint {
  id?: number
  code: string // 模板编码：同租户唯一，创建后不可改
  name: string
  content?: string // 模板内容 JSON：新增时必填；修改基本信息时不提交
  remark?: string
  version?: number // 乐观锁版本号：修改时取自详情带回
  createTime?: Date
}

/** 获取打印模板分页列表：与大屏、数据报表共用返回字段，备注在 description */
export function getPrintPage(params: PageParam) {
  return http.get<PageResult<AjReport>>('/report/aj/print/page', params)
}

/** 获取打印模板详情 */
export function getPrint(id: number) {
  return http.get<AjPrint>(`/report/aj/print/get?id=${id}`)
}

/** 新增打印模板 */
export function createPrint(data: AjPrint) {
  return http.post<number>('/report/aj/print/create', data)
}

/** 修改打印模板：只改名称、备注，必须带详情返回的 version */
export function updatePrint(data: AjPrint) {
  return http.put<boolean>('/report/aj/print/update', data)
}

/** 删除打印模板 */
export function deletePrint(id: number) {
  return http.delete<boolean>(`/report/aj/print/delete?id=${id}`)
}

/** 复制打印模板：版式内容同源，使用新编码、新名称 */
export function copyPrint(data: AjReportCopyReq) {
  return http.post<number>('/report/aj/print/copy', data)
}
