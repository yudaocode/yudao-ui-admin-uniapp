import { http } from '@/http/http'

/** 数据权限 Response VO */
export interface CrmPermissionRespVO {
  id: number // 数据权限编号
  userId: number // 用户编号
  bizType: number // CRM 类型
  bizId: number // CRM 类型数据编号
  level: number // 权限级别
  nickname: string // 用户昵称
  deptName: string // 部门名称
  postNames: string[] // 岗位名称数组
  createTime: Date | string // 创建时间
}

/** 数据权限新增/修改 Request VO */
export interface CrmPermissionSaveReqVO {
  userId: number // 用户编号
  bizType: number // CRM 类型，参见 CrmBizTypeEnum 枚举
  bizId: number // CRM 类型数据编号
  level: number // 权限级别，参见 CrmPermissionLevelEnum 枚举
  toBizTypes?: number[] // 同时添加
}

/** 数据权限更新 Request VO */
export interface CrmPermissionUpdateReqVO {
  ids: number[] // 数据权限编号列表
  bizType: number // CRM 类型，参见 CrmBizTypeEnum 枚举
  bizId: number // CRM 类型数据编号
  level: number // 权限级别，参见 CrmPermissionLevelEnum 枚举
}

/** CRM 业务类型枚举 */
export enum BizTypeEnum {
  CRM_CLUE = 1,
  CRM_CUSTOMER = 2,
  CRM_CONTACT = 3,
  CRM_BUSINESS = 4,
  CRM_CONTRACT = 5,
  CRM_PRODUCT = 6,
  CRM_RECEIVABLE = 7,
  CRM_RECEIVABLE_PLAN = 8,
}

/** CRM 数据权限级别枚举 */
export enum PermissionLevelEnum {
  OWNER = 1,
  READ = 2,
  WRITE = 3,
}

/** CRM 审批状态枚举（对应后端 CrmAuditStatusEnum） */
export enum CrmAuditStatusEnum {
  DRAFT = 0, // 未提交
  PROCESS = 10, // 审批中
  APPROVE = 20, // 审核通过
  REJECT = 30, // 审核不通过
  CANCEL = 40, // 已取消
}

/** CRM 归属场景枚举（列表「我负责的/我参与的/下属负责的」） */
export enum CrmSceneTypeEnum {
  OWNER = 1, // 我负责的
  INVOLVED = 2, // 我参与的
  SUBORDINATE = 3, // 下属负责的
}

/** CRM 归属场景选项（列表归属 tab 与待办筛选共用） */
export const CRM_SCENE_TYPES: { label: string, value: number }[] = [
  { label: '我负责的', value: CrmSceneTypeEnum.OWNER },
  { label: '我参与的', value: CrmSceneTypeEnum.INVOLVED },
  { label: '下属负责的', value: CrmSceneTypeEnum.SUBORDINATE },
]

/** 查询数据权限列表（团队成员） */
export function getPermissionList(params: { bizType: number, bizId: number }) {
  return http.get<CrmPermissionRespVO[]>('/crm/permission/list', params)
}

/** 新增数据权限（添加团队成员） */
export function createPermission(data: CrmPermissionSaveReqVO) {
  return http.post<boolean>('/crm/permission/create', data)
}

/** 更新数据权限（修改团队成员权限级别） */
export function updatePermission(data: CrmPermissionUpdateReqVO) {
  return http.put<boolean>('/crm/permission/update', data)
}

/** 批量删除数据权限（移除团队成员） */
export function deletePermissionList(ids: number[]) {
  return http.delete<boolean>(`/crm/permission/delete?ids=${ids.join(',')}`)
}

/** 删除自己的数据权限（退出团队） */
export function deleteSelfPermission(id: number) {
  return http.delete<boolean>(`/crm/permission/delete-self?id=${id}`)
}
