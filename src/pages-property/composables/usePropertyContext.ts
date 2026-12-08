import type { PropertyContext, PropertyProject } from '@/api/property/common'
import { computed, ref } from 'vue'
import {
  getPropertyContext,
  getSelectedProjectId,
  setSelectedProjectId,
} from '@/api/property/common'
import { useTokenStore } from '@/store/token'

export function usePropertyContext() {
  const tokenStore = useTokenStore()

  const ctxLoading = ref(false)
  const ctxError = ref('')
  const employeeId = ref('')
  const employeeName = ref('')
  const deptName = ref('')
  const projects = ref<PropertyProject[]>([])
  const projectId = ref('')

  const activeProject = computed(() => projects.value.find(p => p.id === projectId.value))

  async function loadContext(): Promise<PropertyContext | null> {
    if (!tokenStore.hasLogin) {
      ctxError.value = '请先登录员工账号后再访问物业工作台'
      employeeId.value = ''
      employeeName.value = ''
      deptName.value = ''
      projects.value = []
      projectId.value = ''
      return null
    }
    ctxLoading.value = true
    ctxError.value = ''
    try {
      const ctx = await getPropertyContext()
      employeeId.value = ctx.employee?.id || ''
      employeeName.value = ctx.employee?.nickname || ctx.employee?.username || ''
      deptName.value = ctx.employee?.deptName || ''
      projects.value = ctx.projects || []
      if (projects.value.length === 0) {
        ctxError.value = '当前员工账号尚未分配任何物业项目权限'
        projectId.value = ''
        return ctx
      }
      const stored = getSelectedProjectId()
      const matched = projects.value.find(p => p.id === stored)
      projectId.value = matched ? matched.id : projects.value[0]!.id
      setSelectedProjectId(projectId.value)
      return ctx
    } catch (err: any) {
      ctxError.value = err?.msg || err?.message || '获取当前员工与项目上下文失败'
      projects.value = []
      projectId.value = ''
      return null
    } finally {
      ctxLoading.value = false
    }
  }

  function pickProject(onChanged?: (nextProjectId: string) => void) {
    if (projects.value.length <= 1)
      return
    uni.showActionSheet({
      itemList: projects.value.map(p => p.name),
      success: (res) => {
        const picked = projects.value[res.tapIndex]
        if (picked && picked.id !== projectId.value) {
          projectId.value = picked.id
          setSelectedProjectId(picked.id)
          onChanged?.(picked.id)
        }
      },
    })
  }

  return {
    tokenStore,
    ctxLoading,
    ctxError,
    employeeId,
    employeeName,
    deptName,
    projects,
    projectId,
    activeProject,
    loadContext,
    pickProject,
  }
}
