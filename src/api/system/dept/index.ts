import { http } from '@/http/http'

/** 部门列表 Request VO */
export interface DeptListReqVO {
  name?: string // 部门名称，模糊匹配
  status?: number // 展示状态，参见 CommonStatusEnum 枚举类
}

/** 部门创建/修改 Request VO */
export interface DeptSaveReqVO {
  id?: number // 部门编号
  name: string // 部门名称
  parentId?: number // 父部门 ID
  sort: number // 显示顺序
  leaderUserId?: number // 负责人的用户编号
  phone?: string // 联系电话
  email?: string // 邮箱
  status: number // 状态，见 CommonStatusEnum 枚举
}

/** 部门信息 Response VO */
export interface DeptRespVO {
  id: number // 部门编号
  name: string // 部门名称
  parentId: number // 父部门 ID
  sort: number // 显示顺序
  leaderUserId?: number // 负责人的用户编号
  phone?: string // 联系电话
  email?: string // 邮箱
  status: number // 状态，见 CommonStatusEnum 枚举
  createTime: Date // 创建时间
  children?: DeptRespVO[] // 子部门，前端构树使用
}

/** 部门精简信息 Response VO */
export interface DeptSimpleRespVO {
  id: number // 部门编号
  name: string // 部门名称
  parentId: number // 父部门 ID
}

/** 获取部门列表 */
export function getDeptList(params?: DeptListReqVO) {
  return http.get<DeptRespVO[]>('/system/dept/list', params)
}

/** 获取部门精简列表 */
export function getSimpleDeptList() {
  return http.get<DeptSimpleRespVO[]>('/system/dept/simple-list')
}

/** 获取部门详情 */
export function getDept(id: number) {
  return http.get<DeptRespVO>(`/system/dept/get?id=${id}`)
}

/** 创建部门 */
export function createDept(data: DeptSaveReqVO) {
  return http.post<number>('/system/dept/create', data)
}

/** 更新部门 */
export function updateDept(data: DeptSaveReqVO) {
  return http.put<boolean>('/system/dept/update', data)
}

/** 删除部门 */
export function deleteDept(id: number) {
  return http.delete<boolean>(`/system/dept/delete?id=${id}`)
}
