/** 菜单项 */
export interface MenuItem {
  key: string // 菜单唯一标识
  name: string // 菜单名称
  icon: string // 菜单图标（支持 @wot-ui/ui 图标名或图片路径）
  url?: string // 跳转路径
  iconColor?: string // 图标颜色（可选）
  visible?: boolean // 是否显示，默认 true
  permission?: string // 权限标识（可选）
  permissions?: string[] // 权限标识列表（任一匹配即展示）
  onlyPc?: boolean // 仅 PC 端可用（移动端点击跳转至提示页）
}

/** 二级分组配置（未做权限过滤） */
export interface MenuSubGroupConfig {
  key: string // 二级分组唯一标识
  name: string // 二级分组名称（空字符串表示不展示小标题，直接平铺菜单）
  visible?: boolean // 是否显示，默认 true
  menus: MenuItem[] // 二级分组下的菜单列表
}

/** 菜单分组配置（未做权限过滤） */
export interface MenuGroupConfig {
  key: string // 分组唯一标识
  name: string // 分组名称
  visible?: boolean // 是否显示，默认 true
  subGroups: MenuSubGroupConfig[] // 二级分组列表
}

/** 菜单模块：src/menu/modules 下各文件默认导出的分组 */
export interface MenuModule extends MenuGroupConfig {
  order: number // 分组排序，升序排列，汇总时去掉
}

/** 菜单模块文件 */
export interface MenuModuleType {
  default: MenuModule
}
