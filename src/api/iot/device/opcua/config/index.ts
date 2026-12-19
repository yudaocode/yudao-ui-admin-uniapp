import { http } from '@/http/http'

/** IoT 设备 OPC UA 连接配置 Response VO */
export interface IotDeviceOpcUaConfigRespVO {
  id: number // 主键
  deviceId: number // 设备编号
  endpointUrl: string // 端点地址
  securityPolicy: string // 安全策略，参见 IotOpcUaSecurityPolicyEnum 枚举
  securityMode: string // 安全模式，参见 IotOpcUaSecurityModeEnum 枚举
  authType: number // 认证方式，参见 IotOpcUaAuthTypeEnum 枚举
  credentialAlias?: string // 凭据别名
  timeout: number // 请求超时时间（毫秒）
  retryInterval: number // 重试间隔（毫秒）
  status: number // 状态，参见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
}

/** 查询设备 OPC UA 连接配置 */
export function getDeviceOpcUaConfig(deviceId: number) {
  return http.get<IotDeviceOpcUaConfigRespVO | null>('/iot/device-opc-ua-config/get', { deviceId })
}
