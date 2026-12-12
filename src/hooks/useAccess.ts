import { useUserStore } from '@/store/user'

/** 全部操作权限，对齐 Vue3 v-hasPermi 的 *:*:*，只认后端实际下发的权限码 */
const ALL_PERMISSION = '*:*:*'
/** 超级管理员角色，对齐 Vue3 v-hasRole / checkRole，只认后端实际下发的角色标识 */
const SUPER_ADMIN = 'super_admin'

/**
 * 取出请求里的有效项：只保留非空白的字符串，比较时仍用原字符串
 * 非数组、空数组、空串、空白串、非字符串和稀疏数组的空位都不算有效项
 */
function getValidItems(values: unknown): string[] {
  if (!Array.isArray(values)) {
    return []
  }
  return values.filter((item): item is string => typeof item === 'string' && item.trim() !== '')
}

/**
 * 权限控制 Hook
 * @description 提供基于角色和权限码的权限判断方法
 */
function useAccess() {
  const userStore = useUserStore()

  /**
   * 基于角色判断是否有权限
   * @description 通过用户的角色列表判断是否具有指定角色；拥有 super_admin 角色时放行（不影响权限码判断）
   * @param roles 需要判断的角色列表
   * @returns 是否具有指定角色中的任意一个
   */
  function hasAccessByRoles(roles: string[]): boolean {
    const validRoles = getValidItems(roles)
    if (validRoles.length === 0) {
      return false
    }
    const userRoleSet = new Set(userStore.roles)
    if (userRoleSet.has(SUPER_ADMIN)) {
      return true
    }
    return validRoles.some(item => userRoleSet.has(item))
  }

  /**
   * 基于权限码判断是否有权限
   * @description 通过用户的权限码列表判断是否具有指定权限；拥有 *:*:* 时放行（不影响角色判断）
   * @param codes 需要判断的权限码列表
   * @returns 是否具有指定权限码中的任意一个
   */
  function hasAccessByCodes(codes: string[]): boolean {
    const validCodes = getValidItems(codes)
    if (validCodes.length === 0) {
      return false
    }
    const userCodesSet = new Set(userStore.permissions)
    if (userCodesSet.has(ALL_PERMISSION)) {
      return true
    }
    return validCodes.some(item => userCodesSet.has(item))
  }

  return {
    hasAccessByCodes,
    hasAccessByRoles,
  }
}

export { useAccess }
export default useAccess
