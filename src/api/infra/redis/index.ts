import { http } from '@/http/http'

/** Redis 命令统计结果 */
export interface RedisCommandStat {
  command: string // Redis 命令
  calls: number // 调用次数
  usec: number // 消耗 CPU 秒数
}

/** Redis 监控信息 Response VO */
export interface RedisMonitorRespVO {
  info: Record<string, string> // Redis info 指令结果,具体字段，查看 Redis 文档
  dbSize: number // Redis key 数量
  commandStats: RedisCommandStat[] // CommandStat 数组
}

/** 查询 Redis 监控信息 */
export function getRedisMonitorInfo() {
  return http.get<RedisMonitorRespVO>('/infra/redis/get-monitor-info')
}
