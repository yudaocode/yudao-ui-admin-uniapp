import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** IoT 产品物模型分页 Request VO */
export interface IotThingModelPageReqVO extends PageParam {
  productId: number // 产品编号
  identifier?: string // 功能标识
  name?: string // 功能名称
  type?: number // 功能类型
}

/** IoT 产品物模型列表 Request VO */
export interface IotThingModelListReqVO {
  productId: number // 产品编号
  identifier?: string // 功能标识
  name?: string // 功能名称
  type?: number // 功能类型
}

/** IoT 产品物模型新增/修改 Request VO */
export interface IotThingModelSaveReqVO {
  id?: number // 编号
  productId: number // 产品ID
  productKey: string // 产品标识
  identifier: string // 功能标识
  name: string // 功能名称
  description?: string // 功能描述
  type: number // 功能类型
  property?: ThingModelProperty // 属性
  service?: ThingModelService // 服务
  event?: ThingModelEvent // 事件
}

/** IoT 产品物模型 Response VO */
export interface IotThingModelRespVO {
  id?: number // 编号
  productId?: number // 产品编号
  productKey?: string // 产品标识
  identifier?: string // 功能标识
  name?: string // 功能名称
  description?: string // 功能描述
  type?: number // 功能类型
  property?: ThingModelProperty // 属性
  event?: ThingModelEvent // 事件
  service?: ThingModelService // 服务
  createTime?: Date // 创建时间
}

/** dataSpecs 数值型数据结构 */
export interface DataSpecsNumberData {
  dataType: string
  max?: string
  min?: string
  step?: string
  precise?: string
  defaultValue?: string
  unit?: string
  unitName?: string
}

/** dataSpecs 枚举型数据结构 */
export interface DataSpecsEnumOrBoolData {
  dataType: string
  defaultValue?: string
  name: string
  value?: number
}

/** 文本/时间型数据规范 */
export interface ThingModelDateOrTextDataSpecs {
  dataType: 'text' | 'date'
  length?: number
  defaultValue?: string
}

/** 数组型数据规范 */
export interface ThingModelArrayDataSpecs {
  dataType: string
  size?: number
  childDataType?: string
  dataSpecsList?: ThingModelDataSpecs[]
}

/** 结构体型数据规范 */
export interface ThingModelStructDataSpecs {
  dataType: string
  identifier?: string
  name?: string
  accessMode?: string
  required?: boolean
  childDataType?: string
  dataSpecs?: ThingModelDataSpecs
  dataSpecsList?: ThingModelDataSpecs[]
}

/** dataSpecs 通用数据结构 */
export type ThingModelDataSpecs
  = | DataSpecsNumberData
    | DataSpecsEnumOrBoolData
    | ThingModelDateOrTextDataSpecs
    | ThingModelArrayDataSpecs
    | ThingModelStructDataSpecs

/** 物模型属性 */
export interface ThingModelProperty {
  identifier?: string
  name?: string
  accessMode?: string
  required?: boolean
  dataType?: string
  description?: string
  dataSpecs?: ThingModelDataSpecs
  dataSpecsList?: ThingModelDataSpecs[]
  value?: number
}

/** 物模型事件 */
export interface ThingModelEvent {
  identifier?: string
  name?: string
  required?: boolean
  type?: string
  description?: string
  outputParams?: ThingModelParam[]
  method?: string
}

/** 物模型服务 */
export interface ThingModelService {
  identifier?: string
  name?: string
  required?: boolean
  callType?: string
  description?: string
  inputParams?: ThingModelParam[]
  outputParams?: ThingModelParam[]
  method?: string
}

/** 物模型参数 */
export interface ThingModelParam {
  identifier: string
  name: string
  direction: string
  paraOrder?: number
  dataType: string
  dataSpecs?: ThingModelDataSpecs
  dataSpecsList?: ThingModelDataSpecs[]
}

/** IoT 产品物模型 TSL Response VO */
export interface IotThingModelTSLRespVO {
  productId: number // 产品编号
  productKey: string // 产品标识
  properties: ThingModelProperty[] // 属性列表
  events: ThingModelEvent[] // 事件列表
  services: ThingModelService[] // 服务列表
}

/** 获取产品物模型分页 */
export function getThingModelPage(params: IotThingModelPageReqVO) {
  return http.get<PageResult<IotThingModelRespVO>>('/iot/thing-model/page', params)
}

/** 获取产品物模型列表 */
export function getThingModelList(params: IotThingModelListReqVO) {
  return http.get<IotThingModelRespVO[]>('/iot/thing-model/list', params)
}

/** 获取产品物模型 TSL */
export function getThingModelTSLByProductId(productId: number) {
  return http.get<IotThingModelTSLRespVO>(`/iot/thing-model/get-tsl?productId=${productId}`)
}

/** 获取产品物模型详情 */
export function getThingModel(id: number) {
  return http.get<IotThingModelRespVO>(`/iot/thing-model/get?id=${id}`)
}

/** 创建产品物模型 */
export function createThingModel(data: IotThingModelSaveReqVO) {
  return http.post<number>('/iot/thing-model/create', data)
}

/** 更新产品物模型 */
export function updateThingModel(data: IotThingModelSaveReqVO) {
  return http.put<boolean>('/iot/thing-model/update', data)
}

/** 删除产品物模型 */
export function deleteThingModel(id: number) {
  return http.delete<boolean>(`/iot/thing-model/delete?id=${id}`)
}
