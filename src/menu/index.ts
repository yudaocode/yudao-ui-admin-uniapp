import type { MenuGroupConfig, MenuModuleType } from './types'

const menuModuleFiles = import.meta.glob<MenuModuleType>('./modules/**/*.ts', {
  eager: true,
})

/** 合并菜单模块的默认导出：按 order 升序排列，并去掉 order */
function mergeMenuModules(menuModules: Record<string, MenuModuleType>): MenuGroupConfig[] {
  return Object.values(menuModules)
    .map(menuModule => menuModule.default)
    .sort((a, b) => a.order - b.order)
    .map(({ order: _order, ...group }) => group)
}

export const menuGroups: MenuGroupConfig[] = mergeMenuModules(menuModuleFiles) // 工作台菜单分组，按各模块的 order 排序
