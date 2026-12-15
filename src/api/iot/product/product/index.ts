import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** IoT 产品分页 Request VO */
export interface IotProductPageReqVO extends PageParam {
  name?: string // 产品名称
  productKey?: string // 产品标识
}

/** IoT 产品新增/修改 Request VO */
export interface IotProductSaveReqVO {
  id?: number // 产品编号
  name: string // 产品名称
  productKey?: string // 产品 Key
  categoryId?: number // 产品分类编号
  icon?: string // 产品图标
  picUrl?: string // 产品图片
  description?: string // 产品描述
  deviceType?: number // 设备类型，参见 IotProductDeviceTypeEnum 枚举
  netType?: number // 联网方式，参见 IotNetTypeEnum 枚举
  protocolType?: string // 协议类型，参见 IotProtocolTypeEnum 枚举
  serializeType?: string // 序列化类型，参见 IotSerializeTypeEnum 枚举
  registerEnabled?: boolean // 是否开启动态注册
}

/** IoT 产品 Response VO */
export interface IotProductRespVO {
  id?: number // 产品编号
  name: string // 产品名称
  productKey: string // 产品标识
  productSecret?: string // 产品密钥
  registerEnabled?: boolean // 是否开启动态注册
  categoryId?: number // 产品分类编号
  categoryName?: string // 产品分类名称
  icon?: string // 产品图标
  picUrl?: string // 产品图片
  description?: string // 产品描述
  status?: number // 产品状态，参见 IotProductStatusEnum 枚举
  deviceType?: number // 设备类型，参见 IotProductDeviceTypeEnum 枚举
  netType?: number // 联网方式，参见 IotNetTypeEnum 枚举
  protocolType?: string // 协议类型，参见 IotProtocolTypeEnum 枚举
  serializeType?: string // 序列化类型，参见 IotSerializeTypeEnum 枚举
  scriptContent?: string // 数据解析脚本（JS ES5）
  scriptEnabled?: boolean // 是否启用数据解析脚本
  createTime?: Date // 创建时间
  deviceCount?: number // 设备数量（前端扩展：详情页通过 getDeviceCount 回填，后端 VO 不返回）
}

/** IoT 产品数据解析脚本更新 Request VO（只提交需要修改的字段） */
export interface IotProductScriptUpdateReqVO {
  id: number // 产品编号
  scriptContent?: string // 数据解析脚本（JS ES5）；空字符串表示清空，仅在停用时允许
  scriptEnabled?: boolean // 是否启用数据解析脚本
}

/** IoT 产品数据解析脚本调试 Request VO */
export interface IotProductScriptDebugReqVO {
  id: number // 产品编号
  scriptContent: string // 数据解析脚本（JS ES5）
  direction: 'decode' | 'encode' // 方向：decode 上行解码，encode 下行编码
  inputHex?: string // 上行原始字节的 HEX（decode 时必填，允许空格）
  message?: {
    method: string // 请求方法，参见 IotDeviceMessageMethodEnum 枚举；只支持 thing.property.set、thing.service.invoke
    requestId?: string // 请求编号，为空时使用 debug
    params?: any // 请求参数
  } // 下行指令（encode 时必填）
}

/** IoT 产品数据解析脚本调试失败信息 */
export interface IotProductScriptDebugError {
  type: 'ERROR' | 'TIMEOUT' | 'REJECTED' | 'OUTPUT_INVALID' | 'ENCODE_EMPTY' // 类型
  message: string // 错误信息
  line?: number // 出错行号
}

/** IoT 产品数据解析脚本调试 Response VO */
export interface IotProductScriptDebugRespVO {
  success: boolean // 是否成功
  durationMs: number // 执行耗时（毫秒）
  message?: {
    method: string // 请求方法，参见 IotDeviceMessageMethodEnum 枚举
    requestId?: string // 请求编号
    params?: any // 请求参数
    code?: number // 响应错误码
    msg?: string // 返回结果信息
    data?: any // 响应结果
  } | null
  standard?: boolean // encode：是否走标准 JSON 下发
  outputHex?: string // encode：下行字节的 HEX
  error?: IotProductScriptDebugError // 失败信息
}

/** IoT 产品设备类型枚举 */
export enum DeviceTypeEnum {
  DEVICE = 0,
  GATEWAY_SUB = 1,
  GATEWAY = 2,
}

/** IoT 协议类型枚举 */
export enum ProtocolTypeEnum {
  TCP = 'tcp',
  UDP = 'udp',
  WEBSOCKET = 'websocket',
  HTTP = 'http',
  MQTT = 'mqtt',
  EMQX = 'emqx',
  COAP = 'coap',
  MODBUS_TCP_CLIENT = 'modbus_tcp_client',
  MODBUS_TCP_SERVER = 'modbus_tcp_server',
  OPC_UA_CLIENT = 'opc_ua_client',
}

/** IoT 序列化类型枚举 */
export enum SerializeTypeEnum {
  JSON = 'json',
  BINARY = 'binary',
}

/** 查询产品分页 */
export function getProductPage(params: IotProductPageReqVO) {
  return http.get<PageResult<IotProductRespVO>>('/iot/product/page', params)
}

/** 查询产品 */
export function getProduct(id: number) {
  return http.get<IotProductRespVO>(`/iot/product/get?id=${id}`)
}

/** 新增产品 */
export function createProduct(data: IotProductSaveReqVO) {
  return http.post<number>('/iot/product/create', data)
}

/** 更新产品 */
export function updateProduct(data: IotProductSaveReqVO) {
  return http.put<boolean>('/iot/product/update', data)
}

/** 删除产品 */
export function deleteProduct(id: number) {
  return http.delete<boolean>(`/iot/product/delete?id=${id}`)
}

/** 更新产品状态 */
export function updateProductStatus(id: number, status: number) {
  return http.put<boolean>(`/iot/product/update-status?id=${id}&status=${status}`)
}

/** 查询产品精简列表 */
export function getSimpleProductList(deviceType?: number) {
  return http.get<IotProductRespVO[]>('/iot/product/simple-list', { deviceType })
}

/** 更新产品数据解析脚本 */
export function updateProductScript(data: IotProductScriptUpdateReqVO) {
  return http.put<boolean>('/iot/product/update-script', data)
}

/** 调试产品数据解析脚本 */
export function debugProductScript(data: IotProductScriptDebugReqVO) {
  return http.post<IotProductScriptDebugRespVO>('/iot/product/debug-script', data)
}

/** 按产品标识查询产品 */
export function getProductByKey(productKey: string) {
  return http.get<IotProductRespVO>('/iot/product/get-by-key', { productKey })
}
