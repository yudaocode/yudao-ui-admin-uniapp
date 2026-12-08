import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 学生分页 Request VO */
export interface Demo03StudentNormalPageReqVO extends PageParam {
  name?: string // 名字
  sex?: number // 性别
  description?: string // 简介
  createTime?: string[] // 创建时间
}

/** 学生新增/修改 Request VO */
export interface Demo03StudentNormalSaveReqVO {
  id?: number // 编号
  name: string // 名字
  sex: number // 性别
  birthday: number // 出生日期
  description: string // 简介
  demo03Courses?: Demo03Course[] // 学生课程列表
  demo03Grade?: Demo03Grade // 学生班级
}

/** 学生 Response VO */
export interface Demo03StudentNormalRespVO {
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

const BASE = '/infra/demo03-student-normal'

/** 获得学生分页 */
export function getDemo03StudentPage(params: Demo03StudentNormalPageReqVO) {
  return http.get<PageResult<Demo03StudentNormalRespVO>>(`${BASE}/page`, params)
}

/** 获得学生 */
export function getDemo03Student(id: number) {
  return http.get<Demo03StudentNormalRespVO>(`${BASE}/get?id=${id}`)
}

/** 创建学生（含子表） */
export function createDemo03Student(data: Demo03StudentNormalSaveReqVO) {
  return http.post<number>(`${BASE}/create`, data)
}

/** 更新学生（含子表） */
export function updateDemo03Student(data: Demo03StudentNormalSaveReqVO) {
  return http.put<boolean>(`${BASE}/update`, data)
}

/** 删除学生 */
export function deleteDemo03Student(id: number) {
  return http.delete<boolean>(`${BASE}/delete?id=${id}`)
}

/** 获取某学生的课程列表 */
export function getDemo03CourseListByStudentId(studentId: number) {
  return http.get<Demo03Course[]>(`${BASE}/demo03-course/list-by-student-id?studentId=${studentId}`)
}

/** 获取某学生的班级 */
export function getDemo03GradeByStudentId(studentId: number) {
  return http.get<Demo03Grade>(`${BASE}/demo03-grade/get-by-student-id?studentId=${studentId}`)
}
