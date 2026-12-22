import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** OA 公文发文新增/修改 Request VO */
export interface OaOfficialDocSendSaveReqVO {
  id?: number // 编号
  templateId?: number // 套红模板编号
  title?: string // 公文标题
  noPrefix?: string // 字号
  year?: number // 年份
  sequence?: number // 第几号文
  secrecyLevel?: number // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number // 紧急程度，字典 oa_official_doc_urgency_level
  disclosureType?: number // 公开类别，字典 oa_official_doc_public_category
  issueTime?: Date // 发文日期
  sendDeptId?: number // 发文部门编号
  mainDeptIds?: number[] // 主送部门编号列表
  copyDeptIds?: number[] // 抄送部门编号列表
  content?: string // 公文正文
  fileUrls?: string[] // 附件地址列表
  formalFileUrl?: string // 正式公文地址
  remark?: string // 附注
}

/** OA 公文发文 Response VO */
export interface OaOfficialDocSendRespVO {
  id: number // 编号
  no?: string // 单据编号
  documentNo?: string // 公文文号
  templateId?: number // 套红模板编号
  title?: string // 公文标题
  noPrefix?: string // 字号
  year?: number // 年份
  sequence?: number // 第几号文
  secrecyLevel?: number // 密级，字典 oa_official_doc_secret_level
  urgencyLevel?: number // 紧急程度，字典 oa_official_doc_urgency_level
  disclosureType?: number // 公开类别，字典 oa_official_doc_public_category
  issueTime?: Date // 发文日期
  sendDeptId?: number // 发文部门编号
  sendDeptName?: string // 发文部门
  mainDeptIds?: number[] // 主送部门编号列表
  mainDeptNames?: string[] // 主送部门
  copyDeptIds?: number[] // 抄送部门编号列表
  copyDeptNames?: string[] // 抄送部门
  signerUserId?: number // 签发人编号
  signerName?: string // 签发人
  content?: string // 公文正文
  fileUrls?: string[] // 附件地址列表
  formalFileUrl?: string // 正式公文地址
  remark?: string // 附注
  status?: number // 审批状态，参见 BpmProcessInstanceStatusEnum 枚举
  processInstanceId?: string // 流程实例编号
  creator?: string // 创建人编号
  createTime?: Date // 创建时间
}

/** OA 公文发文分页 Request VO */
export interface OaOfficialDocSendPageReqVO extends PageParam {
  title?: string // 公文标题
  documentNo?: string // 发文字号
  status?: number // 流程状态
}

/** 查询公文发文分页 */
export function getOfficialDocSendPage(params: OaOfficialDocSendPageReqVO) {
  return http.get<PageResult<OaOfficialDocSendRespVO>>('/oa/officialdoc-send/page', params)
}

/** 查询公文发文详情 */
export function getOfficialDocSend(id: number) {
  return http.get<OaOfficialDocSendRespVO>('/oa/officialdoc-send/get', { id })
}

/** 新增公文发文 */
export function createOfficialDocSend(data: OaOfficialDocSendSaveReqVO) {
  return http.post<number>('/oa/officialdoc-send/create', data)
}

/** 更新公文发文 */
export function updateOfficialDocSend(data: OaOfficialDocSendSaveReqVO) {
  return http.put<boolean>('/oa/officialdoc-send/update', data)
}

/** 删除公文发文 */
export function deleteOfficialDocSend(id: number) {
  return http.delete<boolean>(`/oa/officialdoc-send/delete?id=${id}`)
}

/** 提交公文发文审批 */
export function submitOfficialDocSend(id: number) {
  return http.post<boolean>(`/oa/officialdoc-send/submit?id=${id}`)
}

/** 撤销公文发文审批 */
export function cancelOfficialDocSend(id: number) {
  return http.put<boolean>(`/oa/officialdoc-send/cancel?id=${id}`)
}
