/** 首页指标颜色 */
export const FMS_HOME_METRIC_COLORS = ['#4e80ee', '#f6bd16', '#5ad8a6', '#e8684a', '#9270ca']

/** 格式化金额（空值按 0 展示） */
export function formatFmsAmount(value?: number | null): string {
  return Number(value || 0).toLocaleString('zh-CN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })
}
