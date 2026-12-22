import type { AjReportPageReqVO, AjReportRespVO } from '../report'
import type { PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 打印模板 Response VO */
export interface AjPrintRespVO {
  id: number // 编号
  code: string // 模板编码：同租户唯一，创建后不可改
  name: string // 模板名称
  content?: string // 模板内容 JSON：paper 纸张、template HiPrint 模板；分页列表不返回
  setCode?: string // 关联的数据集编码：只在保存设计时修改
  remark?: string // 备注
  version?: number // 版本号
  createTime?: Date // 创建时间
  updateTime?: Date // 更新时间
}

/** 打印模板新增/修改 Request VO */
export interface AjPrintSaveReqVO {
  id?: number // 编号
  code: string // 模板编码：同租户唯一，创建后不可改
  name: string // 模板名称
  content?: string // 模板内容 JSON：paper 纸张、template HiPrint 模板；新增时必填，修改时不使用
  setCode?: string // 关联的数据集编码：新增时为空不关联；修改时不使用
  remark?: string // 备注
  version?: number // 版本号，修改时必填，取自详情
}

/** 打印模板复制 Request VO */
export interface AjPrintCopyReqVO {
  id: number // 源模板编号
  code: string // 新模板编码
  name: string // 新模板名称
}

/** 查询打印模板分页：与大屏、数据报表共用返回字段，备注在 description */
export function getPrintPage(params: AjReportPageReqVO) {
  return http.get<PageResult<AjReportRespVO>>('/report/aj/print/page', params)
}

/** 查询打印模板 */
export function getPrint(id: number) {
  return http.get<AjPrintRespVO | null>(`/report/aj/print/get?id=${id}`)
}

/** 新增打印模板 */
export function createPrint(data: AjPrintSaveReqVO) {
  return http.post<number>('/report/aj/print/create', data)
}

/** 更新打印模板：只改名称、备注，必须带详情返回的 version */
export function updatePrint(data: AjPrintSaveReqVO) {
  return http.put<boolean>('/report/aj/print/update', data)
}

/** 删除打印模板 */
export function deletePrint(id: number) {
  return http.delete<boolean>(`/report/aj/print/delete?id=${id}`)
}

/** 复制打印模板：版式内容同源，使用新编码、新名称 */
export function copyPrint(data: AjPrintCopyReqVO) {
  return http.post<number>('/report/aj/print/copy', data)
}
