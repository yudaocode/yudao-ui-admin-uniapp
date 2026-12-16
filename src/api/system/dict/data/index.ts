import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 字典数据分页 Request VO */
export interface DictDataPageReqVO extends PageParam {
  label?: string // 字典标签
  dictType?: string // 字典类型，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举
}

/** 字典数据创建/修改 Request VO */
export interface DictDataSaveReqVO {
  id?: number // 字典数据编号
  sort: number // 显示顺序
  label: string // 字典标签
  value: string // 字典值
  dictType: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举
  colorType?: string // 颜色类型，default、primary、success、info、warning、danger
  cssClass?: string // css 样式
  remark?: string // 备注
}

/** 字典数据信息 Response VO */
export interface DictDataRespVO {
  id: number // 字典数据编号
  sort: number // 显示顺序
  label: string // 字典标签
  value: string // 字典值
  dictType: string // 字典类型
  status: number // 状态，参见 CommonStatusEnum 枚举
  colorType?: string // 颜色类型，default、primary、success、info、warning、danger
  cssClass?: string // css 样式
  remark?: string // 备注
  createTime: Date // 创建时间
}

/** 字典数据精简 Response VO */
export interface DictDataSimpleRespVO {
  dictType: string // 字典类型
  value: string // 字典键值
  label: string // 字典标签
  colorType?: string // 颜色类型，default、primary、success、info、warning、danger
  cssClass?: string // css 样式
}

/** 查询字典数据精简列表；hideErrorToast 为 true 时失败不弹提示，由调用方负责反馈 */
export function getSimpleDictDataList(hideErrorToast = false) {
  return http.get<DictDataSimpleRespVO[]>('/system/dict-data/simple-list', undefined, undefined, { hideErrorToast })
}

/** 查询字典数据分页 */
export function getDictDataPage(params: DictDataPageReqVO) {
  return http.get<PageResult<DictDataRespVO>>('/system/dict-data/page', params)
}

/** 查询字典数据 */
export function getDictData(id: number) {
  return http.get<DictDataRespVO>(`/system/dict-data/get?id=${id}`)
}

/** 新增字典数据 */
export function createDictData(data: DictDataSaveReqVO) {
  return http.post<number>('/system/dict-data/create', data)
}

/** 更新字典数据 */
export function updateDictData(data: DictDataSaveReqVO) {
  return http.put<boolean>('/system/dict-data/update', data)
}

/** 删除字典数据 */
export function deleteDictData(id: number) {
  return http.delete<boolean>(`/system/dict-data/delete?id=${id}`)
}
