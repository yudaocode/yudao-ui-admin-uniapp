// IM 本地数据库：统一客户端接口与主键工具
// H5(IndexedDB)、小程序(storage) 与 App(sqlite) 适配层都实现 ImDbClient，业务 store 只依赖该接口

import type { MessageDO } from '@/pages-im/home/types'
import type { DbStoreName } from './types'

/** 数据库消息分页游标 */
interface MessageDOPageCursor {
  sendTime: number
  messageKey: string
}

/** 数据库消息分页结果 */
export interface MessageDOPageResult {
  list: MessageDO[]
  hasMore: boolean
}

/** 跨端本地 DB 客户端接口（去掉 IndexedDB 专有的事务参数，按平台各自实现原子性） */
export interface ImDbClient {
  /** 当前数据库所属用户 */
  readonly userId: number
  open: (userId: number) => Promise<void> // 打开/切换到某账号的库
  close: () => Promise<void> // 关闭连接
  get: <T>(store: DbStoreName, key: string | number) => Promise<T | undefined> // 按主键取单条
  getAll: <T>(store: DbStoreName) => Promise<T[]> // 取整表
  put: <T>(store: DbStoreName, value: T) => Promise<void> // 写入单条
  bulkPut: <T>(store: DbStoreName, values: T[]) => Promise<void> // 批量写入
  delete: (store: DbStoreName, key: string | number) => Promise<void> // 按主键删除
  clearStore: (store: DbStoreName) => Promise<void> // 清空整表
  filter: <T>(store: DbStoreName, predicate: (record: T) => boolean) => Promise<T[]> // 条件过滤（两端都用 JS 过滤，避免索引语义跨端不一致）
  removeWhere: <T>(store: DbStoreName, predicate: (record: T) => boolean) => Promise<void> // 条件删除
  getMessageListByConversation: (
    clientConversationId: string,
    options?: { before?: MessageDOPageCursor, limit?: number }
  ) => Promise<MessageDOPageResult> // 按会话分页取消息
  getSetting: <T>(key: string) => Promise<T | undefined> // 读取设置
  setSetting: <T>(key: string, value: T) => Promise<void> // 写入设置
  setSettingMax: (key: string, value: number) => Promise<void> // 单调递增写入数值设置
}

/** 会话主键：`${type}:${targetId}` */
export function getClientConversationId(type: number, targetId: number): string {
  return `${type}:${targetId}`
}

/** 服务端消息主键 */
export function getServerMessageKey(conversationType: number, id: number): string {
  return `${conversationType}:${id}`
}

/** 客户端临时消息主键 */
export function getClientMessageKey(clientMessageId: string): string {
  return `client:${clientMessageId}`
}
