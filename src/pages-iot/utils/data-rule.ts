import type { IotProductRespVO } from '@/api/iot/product/product'

import { IotDeviceMessageMethodEnum, ProtocolTypeEnum } from '@/utils/constants'

/** 获取标识符留空时的文案：留空表示转发全部；不支持标识符的消息返回空串 */
export function getAllIdentifierLabel(method?: string) {
  switch (method) {
    case IotDeviceMessageMethodEnum.EVENT_POST.method:
      return '全部事件'
    case IotDeviceMessageMethodEnum.PROPERTY_POST.method:
      return '全部属性'
    default:
      return ''
  }
}

/** 获取设备接收转发消息的地址：MQTT、EMQX 为订阅 Topic，CoAP 为观察地址，其他协议没有 */
export function getDeviceReceiveAddress(product?: IotProductRespVO, deviceName?: string) {
  if (!product || !deviceName) {
    return ''
  }
  switch (product.protocolType) {
    case ProtocolTypeEnum.COAP:
      return `/message/${product.productKey}/${deviceName}`
    case ProtocolTypeEnum.EMQX:
    case ProtocolTypeEnum.MQTT:
      return `/sys/${product.productKey}/${deviceName}/thing/message/forward`
    default:
      return ''
  }
}

/** 获取设备接收地址的名称 */
export function getDeviceReceiveAddressLabel(protocolType?: string) {
  return protocolType === ProtocolTypeEnum.COAP ? '观察地址' : '订阅 Topic'
}

/** 获取公共 Topic：产品或后缀为空时返回空串 */
export function getBroadcastTopic(productId?: number, topicSuffix?: string) {
  return productId && topicSuffix ? `/broadcast/${productId}/${topicSuffix}` : ''
}
