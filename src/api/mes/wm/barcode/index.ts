import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** MES 条码清单分页 Request VO */
export interface MesWmBarcodePageReqVO extends PageParam {
  configId?: number // 条码配置编号
  format?: number // 条码格式
  bizType?: number // 业务类型
  content?: string // 条码内容
  bizId?: number // 业务编号
  bizCode?: string // 业务编码
  bizName?: string // 业务名称
  status?: number // 状态
  createTime?: string[] // 创建时间
}

/** MES 条码清单新增/修改 Request VO */
export interface MesWmBarcodeSaveReqVO {
  id?: number // 编号
  configId?: number // 条码配置编号
  bizType: number // 业务类型
  content?: string // 条码内容
  bizId: number // 业务编号
  bizCode: string // 业务编码
  bizName?: string // 业务名称
  status?: number // 状态
  remark?: string // 备注
}

/** MES 条码清单 Response VO */
export interface MesWmBarcodeRespVO {
  id: number // 编号
  configId?: number // 条码配置编号
  format: number // 条码格式
  bizType: number // 业务类型
  content: string // 条码内容
  bizId: number // 业务编号
  bizCode?: string // 业务编码
  bizName?: string // 业务名称
  status: number // 状态
  remark?: string // 备注
  createTime: Date // 创建时间
  printTemplateCode?: string // 打印模板编码（同业务类型、已启用的条码配置所绑定的默认打印模板；为空时使用原条码打印）
}

/** 查询条码分页 */
export function getBarcodePage(params: MesWmBarcodePageReqVO) {
  return http.get<PageResult<MesWmBarcodeRespVO>>('/mes/wm/barcode/page', params)
}

/** 查询条码详情 */
export function getBarcode(id: number) {
  return http.get<MesWmBarcodeRespVO>(`/mes/wm/barcode/get?id=${id}`)
}

/** 根据业务对象获取条码 */
export function getBarcodeByBusiness(bizType: number, bizId: number) {
  return http.get<MesWmBarcodeRespVO>('/mes/wm/barcode/get-by-business', { bizType, bizId })
}

/** 新增条码 */
export function createBarcode(data: MesWmBarcodeSaveReqVO) {
  return http.post<number>('/mes/wm/barcode/create', data)
}

/** 修改条码 */
export function updateBarcode(data: MesWmBarcodeSaveReqVO) {
  return http.put<boolean>('/mes/wm/barcode/update', data)
}

/** 删除条码 */
export function deleteBarcode(id: number) {
  return http.delete<boolean>(`/mes/wm/barcode/delete?id=${id}`)
}

/** 生成条码内容 */
export function generateBarcodeContent(bizType: number, bizCode: string) {
  return http.get<string>('/mes/wm/barcode/generate-content', { bizType, bizCode })
}
