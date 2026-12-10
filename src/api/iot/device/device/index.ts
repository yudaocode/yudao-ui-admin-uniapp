import type { ThingModelDataSpecs } from '@/api/iot/thing-model'
import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** IoT 设备分页 Request VO */
export interface IotDevicePageReqVO extends PageParam {
  deviceName?: string // 设备名称
  nickname?: string // 备注名称
  productId?: number // 产品编号
  deviceType?: number // 设备类型，参见 IotProductDeviceTypeEnum 枚举
  status?: number // 设备状态，参见 IotDeviceStateEnum 枚举
  groupId?: number // 设备分组编号
  gatewayId?: number // 网关设备 ID
}

/** IoT 设备新增/修改 Request VO */
export interface IotDeviceSaveReqVO {
  id?: number // 设备编号
  deviceName?: string // 设备名称
  nickname?: string // 备注名称
  serialNumber?: string // 设备序列号
  picUrl?: string // 设备图片
  groupIds?: number[] // 设备分组编号数组
  productId?: number // 产品编号
  gatewayId?: number // 网关设备 ID
  config?: string // 设备配置
  latitude?: number // 设备位置的纬度
  longitude?: number // 设备位置的经度
}

/** IoT 设备 Response VO */
export interface IotDeviceRespVO {
  id?: number // 设备编号
  deviceName: string // 设备名称
  nickname?: string // 设备备注名称
  serialNumber?: string // 设备序列号
  picUrl?: string // 设备图片
  groupIds?: number[] // 设备分组编号数组
  productId?: number // 产品编号
  productName?: string // 产品名称
  productKey?: string // 产品标识
  deviceType?: number // 设备类型，参见 IotProductDeviceTypeEnum 枚举
  gatewayId?: number // 网关设备 ID
  state?: number // 设备状态，参见 IotDeviceStateEnum 枚举
  onlineTime?: string | Date // 最后上线时间
  offlineTime?: string | Date // 最后离线时间
  activeTime?: string | Date // 设备激活时间
  deviceSecret?: string // 设备密钥，用于设备认证
  config?: string // 设备配置
  latitude?: number // 设备位置的纬度
  longitude?: number // 设备位置的经度
  createTime?: Date // 创建时间
}

/** IoT 设备绑定网关 Request VO */
export interface IotDeviceBindGatewayReqVO {
  subIds: number[] // 子设备编号列表
  gatewayId: number // 网关设备编号
}

/** IoT 设备解绑网关 Request VO */
export interface IotDeviceUnbindGatewayReqVO {
  subIds: number[] // 子设备编号列表
  gatewayId: number // 网关设备编号
}

/** IoT 设备认证信息 Response VO */
export interface IotDeviceAuthInfoRespVO {
  clientId: string // 客户端 ID
  username: string // 用户名
  password: string // 密码
}

/** IoT 设备属性 Response VO */
export interface IotDevicePropertyRespVO {
  identifier: string // 属性标识符
  value: any // 属性值
  updateTime?: number // 更新时间
}

/** IoT 设备属性详细 Response VO */
export interface IotDevicePropertyDetailRespVO extends IotDevicePropertyRespVO {
  name: string // 属性名称
  dataType: string // 数据类型，参见 IotDataSpecsDataTypeEnum 枚举
  dataSpecs?: ThingModelDataSpecs // 数据定义
  dataSpecsList?: ThingModelDataSpecs[] // 数据定义列表
}

/** IoT 设备属性历史数据 Request VO */
export interface IotDevicePropertyHistoryListReqVO {
  deviceId: number // 设备编号
  identifier: string // 属性标识符
  times?: Array<string | Date> // 时间范围
}

/** IoT 设备消息分页 Request VO */
export interface IotDeviceMessagePageReqVO extends PageParam {
  deviceId: number // 设备编号
  method?: string // 消息类型，参见 IotDeviceMessageMethodEnum 枚举
  upstream?: boolean // 是否上行
  reply?: boolean // 是否回复
  identifier?: string // 标识符
  raw?: boolean // 是否有原始帧：true 只看带原始帧（raw 非空）的消息，false 只看没有原始帧的消息
  times?: Array<string | Date> // 时间范围
}

/** IoT 设备消息 Response VO */
export interface IotDeviceMessageRespVO {
  id?: string // 消息编号
  reportTime?: string | Date // 上报时间
  ts?: string | Date // 记录时间戳
  deviceId?: number // 设备编号
  serverId?: string // 服务编号
  upstream?: boolean // 是否上行消息
  reply?: boolean // 是否回复消息
  identifier?: string // 标识符
  requestId?: string // 请求编号
  method?: string // 请求方法，参见 IotDeviceMessageMethodEnum 枚举
  params?: any // 请求参数
  data?: any // 响应结果
  code?: number // 响应错误码
  msg?: string // 响应提示
  raw?: string // 与设备实际收发的原始字节（Base64）；为空表示没有原始帧
}

/** IoT 设备消息对 Response VO */
export interface IotDeviceMessageRespPairVO {
  request?: IotDeviceMessageRespVO // 请求消息
  reply?: IotDeviceMessageRespVO // 响应消息
}

/** IoT 设备消息发送 Request VO */
export interface IotDeviceMessageSendReqVO {
  deviceId: number // 设备编号
  method: string // 请求方法，参见 IotDeviceMessageMethodEnum 枚举
  params?: any // 请求参数
}

/** 查询设备分页 */
export function getDevicePage(params: IotDevicePageReqVO) {
  return http.get<PageResult<IotDeviceRespVO>>('/iot/device/page', params)
}

/** 查询设备 */
export function getDevice(id: number) {
  return http.get<IotDeviceRespVO>(`/iot/device/get?id=${id}`)
}

/** 新增设备 */
export function createDevice(data: IotDeviceSaveReqVO) {
  return http.post<number>('/iot/device/create', data)
}

/** 更新设备 */
export function updateDevice(data: IotDeviceSaveReqVO) {
  return http.put<boolean>('/iot/device/update', data)
}

/** 删除设备 */
export function deleteDevice(id: number) {
  return http.delete<boolean>(`/iot/device/delete?id=${id}`)
}

/** 批量删除设备 */
export function deleteDeviceList(ids: number[]) {
  return http.delete<boolean>('/iot/device/delete-list', undefined, { ids: ids.join(',') })
}

/** 查询设备数量 */
export function getDeviceCount(productId: number) {
  return http.get<number>(`/iot/device/count?productId=${productId}`)
}

/** 查询设备精简列表 */
export function getSimpleDeviceList(deviceType?: number, productId?: number) {
  return http.get<IotDeviceRespVO[]>('/iot/device/simple-list', { deviceType, productId })
}

/** 按产品查询设备精简列表 */
export function getDeviceListByProductId(productId: number) {
  return http.get<IotDeviceRespVO[]>('/iot/device/simple-list', { productId })
}

/** 查询设备位置列表 */
export function getDeviceLocationList() {
  return http.get<IotDeviceRespVO[]>('/iot/device/location-list')
}

/** 查询设备最新属性列表 */
export function getLatestDeviceProperties(params: { deviceId: number }) {
  return http.get<IotDevicePropertyDetailRespVO[]>('/iot/device/property/get-latest', params)
}

/** 查询设备属性历史数据列表 */
export function getHistoryDevicePropertyList(params: IotDevicePropertyHistoryListReqVO) {
  return http.get<IotDevicePropertyRespVO[]>('/iot/device/property/history-list', params)
}

/** 查询设备连接信息 */
export function getDeviceAuthInfo(id: number) {
  return http.get<IotDeviceAuthInfoRespVO>('/iot/device/get-auth-info', { id })
}

/** 查询设备消息分页 */
export function getDeviceMessagePage(params: IotDeviceMessagePageReqVO) {
  return http.get<PageResult<IotDeviceMessageRespVO>>('/iot/device/message/page', params)
}

/** 查询设备消息对分页 */
export function getDeviceMessagePairPage(params: IotDeviceMessagePageReqVO) {
  return http.get<PageResult<IotDeviceMessageRespPairVO>>('/iot/device/message/pair-page', params)
}

/** 发送设备消息 */
export function sendDeviceMessage(data: IotDeviceMessageSendReqVO) {
  return http.post<boolean>('/iot/device/message/send', data)
}

/** 绑定子设备到网关 */
export function bindDeviceGateway(data: IotDeviceBindGatewayReqVO) {
  return http.put<boolean>('/iot/device/bind-gateway', data)
}

/** 解绑子设备与网关 */
export function unbindDeviceGateway(data: IotDeviceUnbindGatewayReqVO) {
  return http.put<boolean>('/iot/device/unbind-gateway', data)
}

/** 查询网关的子设备列表 */
export function getSubDeviceList(gatewayId: number) {
  return http.get<IotDeviceRespVO[]>('/iot/device/sub-device-list', { gatewayId })
}

/** 查询未绑定网关的子设备分页 */
export function getUnboundSubDevicePage(params: IotDevicePageReqVO) {
  return http.get<PageResult<IotDeviceRespVO>>('/iot/device/unbound-sub-device-page', params)
}
