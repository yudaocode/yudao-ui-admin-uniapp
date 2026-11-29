import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'
import { useTokenStore } from '@/store/token'
import { useUserStore } from '@/store/user'
import { getEnvBaseUrl } from '@/utils'

/** AI 技能 */
export interface Skill {
  id?: number // 编号
  name: string // 名称：英文字母、数字、中划线，最多 100 字符，创建后不可修改
  description?: string // 简介：给人阅读，与 SKILL.md 头信息的 description 互不联动
  version: string // 版本
  status: number // 状态
  userId?: number // 所有者编号：新增时由服务端取登录用户
  publicStatus?: boolean // 是否公开到市场（仅控制台使用，用户侧页面不展示）
  fileCount?: number // 文件数量
  agentNames?: string[] // 引用的 Agent 名称
  createTime?: string // 创建时间
  updateTime?: string // 更新时间
}

/** AI 技能文件 */
export interface SkillFile {
  id: number // 编号
  skillId: number // 技能编号
  parentId: number // 父目录编号，根目录为 0
  name: string // 名称
  type: number // 类型，参见 AiSkillFileTypeEnum
  fileType?: string // 文件扩展名
  content?: string // 文件内容
  fileSize?: number // 内容字节数
  locked: boolean // 是否固定：不可重命名、移动、删除
  sort: number // 排序
  createTime?: string // 创建时间
  updateTime?: string // 更新时间
  children?: SkillFile[] // 子节点
}

/** 新增技能文件请求 */
export interface SkillFileCreateReq {
  skillId: number
  parentId: number
  name: string
  type: number
}

/** 查询技能分页（控制台） */
export function getSkillPage(params: PageParam) {
  return http.get<PageResult<Skill>>('/ai1/skill/page', params)
}

/** 查询我的技能分页 */
export function getSkillMyPage(params: PageParam) {
  return http.get<PageResult<Skill>>('/ai1/skill/my-page', params)
}

/** 查询技能市场分页 */
export function getSkillMarketPage(params: PageParam) {
  return http.get<PageResult<Skill>>('/ai1/skill/market-page', params)
}

/** 查询技能详情：本人的、公开的，或拥有发布权限的管理员可看 */
export function getSkill(id: number) {
  return http.get<Skill>(`/ai1/skill/get?id=${id}`)
}

/** 查询当前用户可用的技能精简列表：只有编号、名称、描述 */
export function getSimpleSkillList() {
  return http.get<Skill[]>('/ai1/skill/simple-list')
}

/** 新增我的技能 */
export function createSkillMy(data: Skill) {
  return http.post<number>('/ai1/skill/create-my', data)
}

/** ZIP 导入我的技能：单个 ZIP 对应一个技能，根级必须有 SKILL.md */
export async function importSkillMy(filePath: string) {
  const userStore = useUserStore()
  const token = await useTokenStore().tryGetValidToken()
  return new Promise<number>((resolve, reject) => {
    uni.uploadFile({
      url: `${getEnvBaseUrl()}/ai1/skill/import-my`,
      filePath,
      name: 'file',
      header: {
        'Accept': '*/*',
        'tenant-id': userStore.tenantId,
        'Authorization': `Bearer ${token}`,
      },
      success: (res) => {
        try {
          const result = JSON.parse(res.data)
          if (res.statusCode === 200 && result.code === 0) {
            resolve(result.data)
          } else {
            reject(new Error(result.msg || '导入失败'))
          }
        } catch {
          reject(new Error('导入失败'))
        }
      },
      fail: reject,
    })
  })
}

/** AI 生成 SKILL.md 草稿：按需求说明生成整篇，不带当前内容；只返回文本，不落库 */
export function generateSkillDraft(data: { skillId: number, requirement?: string }) {
  return http.post<string>('/ai1/skill/generate-draft', data, undefined, undefined, { timeout: 120000 })
}

/** AI 优化 / 改写 SKILL.md 草稿：基于非空的当前内容；只返回文本，不落库 */
export function optimizeSkillDraft(data: { skillId: number, requirement?: string, content: string }) {
  return http.post<string>('/ai1/skill/optimize-draft', data, undefined, undefined, { timeout: 120000 })
}

/** 修改我的技能 */
export function updateSkillMy(data: Skill) {
  return http.put<boolean>('/ai1/skill/update-my', data)
}

/** 上架 / 下架技能到市场（控制台） */
export function updateSkillPublicStatus(id: number, publicStatus: boolean) {
  return http.put<boolean>('/ai1/skill/update-public-status', undefined, { id, publicStatus })
}

/** 删除我的技能 */
export function deleteSkillMy(id: number) {
  return http.delete<boolean>(`/ai1/skill/delete-my?id=${id}`)
}

/** 查询技能文件列表 */
export function getSkillFileList(skillId: number) {
  return http.get<SkillFile[]>(`/ai1/skill/file/list?skillId=${skillId}`)
}

/** 查询技能文件详情 */
export function getSkillFile(id: number) {
  return http.get<SkillFile>(`/ai1/skill/file/get?id=${id}`)
}

/** 新增技能文件 */
export function createSkillFile(data: SkillFileCreateReq) {
  return http.post<number>('/ai1/skill/file/create', data)
}

/** 重命名技能文件 */
export function renameSkillFile(data: { id: number, name: string }) {
  return http.put<boolean>('/ai1/skill/file/rename', data)
}

/** 移动技能文件 */
export function moveSkillFile(data: { id: number, parentId: number }) {
  return http.put<boolean>('/ai1/skill/file/move', data)
}

/** 修改技能文件内容 */
export function updateSkillFileContent(data: { id: number, content: string }) {
  return http.put<boolean>('/ai1/skill/file/update-content', data)
}

/** 删除技能文件 */
export function deleteSkillFile(id: number) {
  return http.delete<boolean>(`/ai1/skill/file/delete?id=${id}`)
}
