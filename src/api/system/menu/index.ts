import { http } from '@/http/http'

/** 菜单列表 Request VO */
export interface MenuListReqVO {
  name?: string // 菜单名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 菜单创建/修改 Request VO */
export interface MenuSaveVO {
  id?: number // 菜单编号
  name: string // 菜单名称
  permission?: string // 权限标识，仅菜单类型为按钮时，才需要传递
  type: number // 类型，参见 MenuTypeEnum 枚举类
  sort: number // 显示顺序
  parentId: number // 父菜单 ID
  path?: string // 路由地址，仅菜单类型为菜单或者目录时，才需要传
  icon?: string // 菜单图标，仅菜单类型为菜单或者目录时，才需要传
  component?: string // 组件路径，仅菜单类型为菜单时，才需要传
  componentName?: string // 组件名
  status: number // 状态，见 CommonStatusEnum 枚举
  visible?: boolean // 是否可见
  keepAlive?: boolean // 是否缓存
  alwaysShow?: boolean // 是否总是显示
}

/** 菜单信息 Response VO */
export interface MenuRespVO {
  id: number // 菜单编号
  name: string // 菜单名称
  permission?: string // 权限标识，仅菜单类型为按钮时，才需要传递
  type: number // 类型，参见 MenuTypeEnum 枚举类
  sort: number // 显示顺序
  parentId: number // 父菜单 ID
  path?: string // 路由地址，仅菜单类型为菜单或者目录时，才需要传
  icon?: string // 菜单图标，仅菜单类型为菜单或者目录时，才需要传
  component?: string // 组件路径，仅菜单类型为菜单时，才需要传
  componentName?: string // 组件名
  status: number // 状态，见 CommonStatusEnum 枚举
  visible?: boolean // 是否可见
  keepAlive?: boolean // 是否缓存
  alwaysShow?: boolean // 是否总是显示
  createTime: string // 创建时间
  children?: MenuRespVO[] // 子菜单，前端构树使用
}

/** 菜单精简信息 Response VO */
export interface MenuSimpleRespVO {
  id: number // 菜单编号
  name: string // 菜单名称
  parentId: number // 父菜单 ID
  type: number // 类型，参见 MenuTypeEnum 枚举类
  children?: MenuSimpleRespVO[] // 子菜单，前端构树使用
}

/** 获取菜单列表 */
export function getMenuList(params?: MenuListReqVO) {
  return http.get<MenuRespVO[]>('/system/menu/list', params)
}

/** 获取菜单精简信息列表 */
export function getSimpleMenuList() {
  return http.get<MenuSimpleRespVO[]>('/system/menu/simple-list')
}

/** 获取菜单详情 */
export function getMenu(id: number) {
  return http.get<MenuRespVO>(`/system/menu/get?id=${id}`)
}

/** 创建菜单 */
export function createMenu(data: MenuSaveVO) {
  return http.post<number>('/system/menu/create', data)
}

/** 更新菜单 */
export function updateMenu(data: MenuSaveVO) {
  return http.put<boolean>('/system/menu/update', data)
}

/** 删除菜单 */
export function deleteMenu(id: number) {
  return http.delete<boolean>(`/system/menu/delete?id=${id}`)
}
