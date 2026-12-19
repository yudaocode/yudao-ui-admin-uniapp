import type { Toast } from '@wot-ui/ui/components/wd-toast/types'

/** 执行前端批量操作，并提示成功和失败数量；toast 由调用方在 setup 中通过 useToast() 获得 */
export async function executeBatch(requests: Promise<unknown>[], toast: Toast) {
  const results = await Promise.allSettled(requests)
  const successCount = results.filter(result => result.status === 'fulfilled').length
  const failureCount = results.length - successCount
  const content = `操作完成：成功 ${successCount} 个，失败 ${failureCount} 个`
  if (failureCount === 0) {
    toast.success(content)
  } else if (successCount > 0) {
    toast.warning(content)
  } else {
    toast.error(content)
  }
  return successCount > 0
}
