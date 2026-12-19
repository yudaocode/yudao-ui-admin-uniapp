/** 延迟指定毫秒 */
export function sleep(ms: number) {
  return new Promise(resolve => setTimeout(resolve, ms))
}
