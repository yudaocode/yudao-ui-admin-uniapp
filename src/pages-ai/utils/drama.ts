/**
 * AI 短剧：候选图选用等工具方法
 */

/** 获得选用的候选图：未选用时为空 */
export function getSelectedImageUrl(imageUrls?: string[], selectedIndex?: number) {
  if (!imageUrls?.length || selectedIndex === undefined || selectedIndex === null) {
    return undefined
  }
  return imageUrls[selectedIndex]
}
