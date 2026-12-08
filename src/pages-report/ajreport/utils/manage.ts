import type { AjReportRespVO } from '@/api/report/ajreport/report'
import type { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { ref } from 'vue'
import { deleteDashboard } from '@/api/report/ajreport/dashboard'
import { deleteDocument } from '@/api/report/ajreport/document'
import { deletePrint } from '@/api/report/ajreport/print'
import { useAccess } from '@/hooks/useAccess'
import { AJ_MANAGE_PERMISSIONS } from './constants'

/** 管理域：数据报表、大屏、打印模板，各有一组权限和接口 */
export type AjDomain = 'document' | 'dashboard' | 'print'

/** 各管理域的名称、权限、接口；删除提示同 Vue3 列表 */
export const AJ_DOMAIN_CONFIG: Record<AjDomain, {
  name: string // 对象名称
  permissions: { create: string, update: string, delete: string, share: string }
  formUrl: string // 基本信息表单页
  reloadEvent: string // 列表刷新事件
  remove: (id: number) => Promise<any>
  deleteMessage: (item: AjReportRespVO) => string
}> = {
  document: {
    name: '报表',
    permissions: AJ_MANAGE_PERMISSIONS.DOCUMENT,
    formUrl: '/pages-report/ajreport/form/index?domain=document',
    reloadEvent: 'report:aj:document:reload',
    remove: deleteDocument,
    deleteMessage: () => '删除报表会同时删除报表内容，并同时撤销该报表的全部分享，是否确认删除？',
  },
  dashboard: {
    name: '大屏',
    permissions: AJ_MANAGE_PERMISSIONS.DASHBOARD,
    formUrl: '/pages-report/ajreport/form/index?domain=dashboard',
    reloadEvent: 'report:aj:dashboard:reload',
    remove: deleteDashboard,
    deleteMessage: item => `是否确认删除大屏「${item.name}」？删除会同时撤销该大屏的全部分享，分享链接将无法访问。`,
  },
  print: {
    name: '打印模板',
    permissions: AJ_MANAGE_PERMISSIONS.PRINT,
    formUrl: '/pages-report/ajreport/print/form/index',
    reloadEvent: 'report:aj:print:reload',
    remove: deletePrint,
    deleteMessage: item => `是否确认删除打印模板「${item.name}」？`,
  },
}

/** 解析路由里的管理域：只接受三个固定值 */
export function parseDomain(value?: string): AjDomain | undefined {
  return value === 'document' || value === 'dashboard' || value === 'print' ? value : undefined
}

/**
 * 列表卡片「更多」操作：按权限列出编辑、复制、分享、删除，删除二次确认后刷新列表
 *
 * @param dialog 页面的弹框实例：与 useAdminWeb 共用同一个，见 useAdminWeb 的说明
 */
export function useReportManage(domain: AjDomain, dialog: ReturnType<typeof useDialog>) {
  const config = AJ_DOMAIN_CONFIG[domain]
  const { hasAccessByCodes } = useAccess()
  const toast = useToast()

  const actionVisible = ref(false) // 操作菜单
  const actionItem = ref<AjReportRespVO>() // 当前操作的卡片
  const copyVisible = ref(false) // 复制弹窗
  const shareVisible = ref(false) // 分享弹窗
  let deleting = false // 删除处理中

  /** 新增入口 */
  const canCreate = () => hasAccessByCodes([config.permissions.create])

  /** 当前用户可用的操作 */
  function getActions() {
    const actions: { name: string, value: string }[] = []
    if (hasAccessByCodes([config.permissions.update])) {
      actions.push({ name: '编辑', value: 'update' })
    }
    if (hasAccessByCodes([config.permissions.create])) {
      actions.push({ name: '复制', value: 'copy' })
    }
    if (hasAccessByCodes([config.permissions.share])) {
      actions.push({ name: '分享', value: 'share' })
    }
    if (hasAccessByCodes([config.permissions.delete])) {
      actions.push({ name: '删除', value: 'delete' })
    }
    return actions
  }

  /** 打开操作菜单 */
  function openActions(item: AjReportRespVO) {
    actionItem.value = item
    actionVisible.value = true
  }

  /** 新增 */
  function handleCreate() {
    uni.navigateTo({ url: config.formUrl })
  }

  /** 选择操作 */
  function handleAction({ item }: { item: { value: string } }) {
    const row = actionItem.value
    if (!row?.id) {
      toast.show(`${config.name}数据缺少编号，请刷新列表后重试`)
      return
    }
    if (item.value === 'update') {
      uni.navigateTo({ url: `${config.formUrl}${config.formUrl.includes('?') ? '&' : '?'}id=${row.id}` })
    } else if (item.value === 'copy') {
      copyVisible.value = true
    } else if (item.value === 'share') {
      shareVisible.value = true
    } else if (item.value === 'delete') {
      handleDelete(row)
    }
  }

  /** 删除：后端同时撤销分享；处理中忽略重复触发，避免重复弹确认框 */
  async function handleDelete(row: AjReportRespVO) {
    if (deleting) {
      return
    }
    deleting = true
    try {
      try {
        await dialog.confirm({ title: '提示', msg: config.deleteMessage(row) })
      } catch {
        return
      }
      await config.remove(row.id!)
      toast.success('删除成功')
      uni.$emit(config.reloadEvent)
    } finally {
      deleting = false
    }
  }

  return {
    config,
    canCreate,
    getActions,
    actionVisible,
    actionItem,
    copyVisible,
    shareVisible,
    openActions,
    handleCreate,
    handleAction,
  }
}
