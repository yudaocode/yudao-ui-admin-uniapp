/** 识别耗时：毫秒转秒 */
export function formatOcrDuration(duration?: number | null) {
  if (duration === undefined || duration === null) {
    return '-'
  }
  return `${(duration / 1000).toFixed(1)} 秒`
}
