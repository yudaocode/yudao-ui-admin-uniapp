import { http } from '@/http/http'

/** 赋予角色菜单 Request VO */
export interface PermissionAssignRoleMenuReqVO {
  roleId: number // 角色编号
  menuIds?: number[] // 菜单编号列表
}

/** 赋予角色数据权限 Request VO */
export interface PermissionAssignRoleDataScopeReqVO {
  roleId: number // 角色编号
  dataScope: number // 数据范围，参见 DataScopeEnum 枚举类
  dataScopeDeptIds?: number[] // 部门编号列表，只有范围类型为 DEPT_CUSTOM 时，该字段才需要
}

/** 获取角色拥有的菜单列表 */
export function getRoleMenuList(roleId: number) {
  return http.get<number[]>(`/system/permission/list-role-menus?roleId=${roleId}`)
}

/** 分配角色菜单权限 */
export function assignRoleMenu(data: PermissionAssignRoleMenuReqVO) {
  return http.post<boolean>('/system/permission/assign-role-menu', data)
}

/** 分配角色数据权限 */
export function assignRoleDataScope(data: PermissionAssignRoleDataScopeReqVO) {
  return http.post<boolean>('/system/permission/assign-role-data-scope', data)
}

/** 获取用户拥有的角色列表 */
export function getUserRoleIds(userId: number) {
  return http.get<number[]>(`/system/permission/list-user-roles?userId=${userId}`)
}

/** 分配用户角色 */
export function assignUserRole(userId: number, roleIds: number[]) {
  return http.post<boolean>('/system/permission/assign-user-role', { userId, roleIds })
}
