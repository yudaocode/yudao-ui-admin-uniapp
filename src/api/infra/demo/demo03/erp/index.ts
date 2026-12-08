import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 学生分页 Request VO */
export interface Demo03StudentErpPageReqVO extends PageParam {
  name?: string // 名字
  sex?: number // 性别
  description?: string // 简介
  createTime?: string[] // 创建时间
}

/** 学生新增/修改 Request VO */
export interface Demo03StudentErpSaveReqVO {
  id?: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生日期
  description: string // 简介
}

/** 学生 Response VO */
export interface Demo03StudentErpRespVO {
  id: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生日期
  description: string // 简介
  createTime: number // 创建时间
}

/** 学生课程（后端直接使用 Demo03CourseDO） */
export interface Demo03Course {
  id?: number // 编号
  studentId?: number // 学生编号
  name?: string // 名字
  score?: number // 分数
}

/** 学生班级（后端直接使用 Demo03GradeDO） */
export interface Demo03Grade {
  id?: number // 编号
  studentId?: number // 学生编号
  name?: string // 名字
  teacher?: string // 班主任
}

const BASE = '/infra/demo03-student-erp'

/** 获得学生分页 */
export function getDemo03StudentPage(params: Demo03StudentErpPageReqVO) {
  return http.get<PageResult<Demo03StudentErpRespVO>>(`${BASE}/page`, params)
}

/** 获得学生 */
export function getDemo03Student(id: number) {
  return http.get<Demo03StudentErpRespVO>(`${BASE}/get?id=${id}`)
}

/** 创建学生 */
export function createDemo03Student(data: Demo03StudentErpSaveReqVO) {
  return http.post<number>(`${BASE}/create`, data)
}

/** 更新学生 */
export function updateDemo03Student(data: Demo03StudentErpSaveReqVO) {
  return http.put<boolean>(`${BASE}/update`, data)
}

/** 删除学生 */
export function deleteDemo03Student(id: number) {
  return http.delete<boolean>(`${BASE}/delete?id=${id}`)
}

// ==================== 子表：学生课程 ====================

/** 获取学生课程分页 */
export function getDemo03CoursePage(params: PageParam & { studentId: number }) {
  return http.get<PageResult<Demo03Course>>(`${BASE}/demo03-course/page`, params)
}

/** 获取学生课程详情 */
export function getDemo03Course(id: number) {
  return http.get<Demo03Course>(`${BASE}/demo03-course/get?id=${id}`)
}

/** 创建学生课程 */
export function createDemo03Course(data: Demo03Course) {
  return http.post<number>(`${BASE}/demo03-course/create`, data)
}

/** 更新学生课程 */
export function updateDemo03Course(data: Demo03Course) {
  return http.put<boolean>(`${BASE}/demo03-course/update`, data)
}

/** 删除学生课程 */
export function deleteDemo03Course(id: number) {
  return http.delete<boolean>(`${BASE}/demo03-course/delete?id=${id}`)
}

// ==================== 子表：学生班级 ====================

/** 获取学生班级分页 */
export function getDemo03GradePage(params: PageParam & { studentId: number }) {
  return http.get<PageResult<Demo03Grade>>(`${BASE}/demo03-grade/page`, params)
}

/** 获取学生班级详情 */
export function getDemo03Grade(id: number) {
  return http.get<Demo03Grade>(`${BASE}/demo03-grade/get?id=${id}`)
}

/** 创建学生班级 */
export function createDemo03Grade(data: Demo03Grade) {
  return http.post<number>(`${BASE}/demo03-grade/create`, data)
}

/** 更新学生班级 */
export function updateDemo03Grade(data: Demo03Grade) {
  return http.put<boolean>(`${BASE}/demo03-grade/update`, data)
}

/** 删除学生班级 */
export function deleteDemo03Grade(id: number) {
  return http.delete<boolean>(`${BASE}/demo03-grade/delete?id=${id}`)
}
