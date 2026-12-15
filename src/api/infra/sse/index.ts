import { http } from '@/http/http'
import { getEnvBaseUrlRoot } from '@/utils'

/** SSE 配置 Response VO */
export interface SseConfigRespVO {
  sseEnabled: boolean // SSE 是否开启
  ssePath?: string // SSE 接口路径前缀
  sseHeartbeatInterval?: number // SSE 心跳间隔，单位：毫秒
  sseRetryInterval?: number // SSE 重连间隔，单位：毫秒
  websocketEnabled: boolean // WebSocket 是否开启，通知推送弹窗选择推送方式使用
}

/** SSE 演示消息发送 Request VO */
export interface SseDemoSendReqVO {
  toUserId?: number // 接收人编号，为空时发送给所有管理员
  text: string // 消息内容
}

/** 查询 SSE 配置 */
export function getSseConfig() {
  return http.get<SseConfigRespVO>('/infra/sse/get-config')
}

/** 发送 SSE 演示消息 */
export function sendSseDemo(data: SseDemoSendReqVO) {
  return http.post<string>('/infra/sse/send-demo', data)
}

/** 关闭 SSE 连接：SSE 接口不带 /admin-api 前缀，用根路径完整地址，仍携带令牌和租户 */
export function closeSseConnection(connectionId: string, ssePath = '/infra/sse') {
  return http.post<boolean>(`${getEnvBaseUrlRoot()}${ssePath}/close`, undefined, { connectionId }, undefined, { isExternal: false })
}
