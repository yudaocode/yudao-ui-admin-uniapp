import { http } from '@/http/http'

/** 员工字段配置 */
export interface HrmEmployeeFieldConfigRespVO {
  name: string // 字段名称
  title: string // 字段标题
  groupName: string // 字段分组名称
  visible: boolean // 是否显示
  editable?: boolean // 是否允许员工编辑
  visibleLocked: boolean // 是否锁定显示
  editableLocked: boolean // 是否锁定编辑
}

/** 员工字段配置保存 Request VO */
export interface HrmEmployeeFieldConfigSaveReqVO {
  name: string // 字段名称
  visible: boolean // 是否显示
  editable?: boolean // 是否允许员工编辑
}

/** 新建员工字段配置保存 Request VO */
export interface HrmEmployeeCreateFieldConfigSaveReqVO {
  entryStatus: number // 入职状态，参见 HrmEmployeeEntryStatusEnum 枚举
  fields: HrmEmployeeFieldConfigSaveReqVO[] // 字段配置列表
}

/** 员工档案字段配置保存 Request VO */
export interface HrmEmployeeArchiveFieldConfigSaveReqVO {
  fields: HrmEmployeeFieldConfigSaveReqVO[] // 字段配置列表
}

/** 查询新建员工字段配置列表 */
export function getEmployeeCreateFieldConfigList(entryStatus: number) {
  return http.get<HrmEmployeeFieldConfigRespVO[]>('/hrm/employee/config/create-field/list', { entryStatus })
}

/** 保存新建员工字段配置 */
export function saveEmployeeCreateFieldConfig(data: HrmEmployeeCreateFieldConfigSaveReqVO) {
  return http.put<boolean>('/hrm/employee/config/create-field/save', data)
}

/** 查询员工档案字段配置列表 */
export function getEmployeeArchiveFieldConfigList() {
  return http.get<HrmEmployeeFieldConfigRespVO[]>('/hrm/employee/config/archive-field/list')
}

/** 保存员工档案字段配置 */
export function saveEmployeeArchiveFieldConfig(data: HrmEmployeeArchiveFieldConfigSaveReqVO) {
  return http.put<boolean>('/hrm/employee/config/archive-field/save', data)
}
