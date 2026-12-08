import type { BpmProcessDefinitionRespVO } from '@/api/bpm/definition'
import type { BpmTaskRespVO } from '@/api/bpm/task'
import type { PageParam, PageResult } from '@/http/types'
import type {
  BpmCandidateStrategyEnum,
  BpmNodeTypeEnum,
} from '@/utils/constants'
import { http } from '@/http/http'

/** 用户精简信息 VO */
export interface UserSimpleBaseVO {
  id: number // 用户编号
  nickname: string // 用户昵称
  avatar?: string // 用户头像
  deptId?: number // 部门编号
  deptName?: string // 部门名称
}

/** 流程实例分页 Request VO */
export interface BpmProcessInstancePageReqVO extends PageParam {
  name?: string // 流程名称
  processDefinitionKey?: string // 流程定义的标识
  status?: number // 流程实例的状态
  category?: string // 流程分类
  createTime?: string[] // 创建时间
  endTime?: string[] // 结束时间
  startUserId?: number // 发起用户编号
  formFieldsParams?: string // 动态表单字段查询 JSON Str
}

/** 流程实例的任务 */
export interface BpmProcessInstanceTask {
  id: string // 任务编号
  name: string // 任务名称
}

/** 流程实例 Response VO */
export interface BpmProcessInstanceRespVO {
  id: string // 流程实例的编号
  name: string // 流程名称
  status: number // 流程实例的状态
  category?: string // 流程分类
  categoryName?: string // 流程分类名称
  createTime?: Date // 创建时间（任务列表的 processInstance 返回）
  startTime?: Date // 发起时间
  endTime?: Date // 结束时间
  startUser?: UserSimpleBaseVO // 发起的用户
  businessKey?: string // 业务的唯一标识
  formVariables?: Record<string, any> // 提交的表单值
  processDefinition?: BpmProcessDefinitionRespVO // 流程定义
  tasks?: BpmProcessInstanceTask[] // 当前审批中的任务
  summary?: {
    key: string
    value: string
  }[] // 摘要
}

/** 审批详情 Request VO */
export interface BpmApprovalDetailReqVO {
  processDefinitionId?: string // 流程定义的编号
  processVariablesStr?: string // 流程变量 JSON 字符串
  processInstanceId?: string // 流程实例的编号
  activityId?: string // 流程活动编号
  taskId?: string // 流程任务编号
}

/** 审批详情 Response VO */
export interface BpmApprovalDetailRespVO {
  processInstance: BpmProcessInstanceRespVO // 流程实例
  processDefinition: BpmProcessDefinitionRespVO // 流程定义
  activityNodes: BpmApprovalDetailActivityNode[] // 活动节点列表
  todoTask?: BpmTaskRespVO // 待办任务
  formFieldsPermission?: Record<string, string> // 表单字段权限
  status?: number // 流程实例的状态
  revisionTaskId?: string // 退回修改中的任务编号：当前用户是修改人时返回
  revisionId?: string // 退回修改的批次编号：重新提交时传递
}

/** 审批详情的活动节点 */
export interface BpmApprovalDetailActivityNode {
  candidateStrategy?: BpmCandidateStrategyEnum // 候选人策略
  candidateUsers?: UserSimpleBaseVO[] // 候选人用户列表
  endTime?: Date // 节点结束时间
  id: string // 节点编号
  name: string // 节点名称
  nodeType: BpmNodeTypeEnum // 节点类型
  startTime?: Date // 节点开始时间
  status: number // 节点状态
  processInstanceId?: string // 子流程的流程实例编号
  tasks: BpmApprovalDetailActivityNodeTask[] // 审批任务列表
}

/** 审批详情的活动节点任务 */
export interface BpmApprovalDetailActivityNodeTask {
  id: string // 任务编号
  assigneeUser: UserSimpleBaseVO // 任务处理人
  ownerUser: UserSimpleBaseVO // 任务所属人
  reason: string // 审批意见
  attachments?: string[] // 附件
  signPicUrl: string // 签名照片
  status: number // 任务状态
  revisionTargetNode?: string // 退回修改的目标节点
  revisionTargetNodeName?: string // 退回修改的目标节点名称
  revisionAssigneeUser?: UserSimpleBaseVO // 退回修改的处理人
}

/** 抄送流程分页 Request VO */
export interface BpmProcessInstanceCopyPageReqVO extends PageParam {
  processInstanceName?: string // 流程名称
  createTime?: string[] // 抄送时间
}

/** 抄送流程 Response VO */
export interface BpmProcessInstanceCopyRespVO {
  id: number // 抄送主键
  processInstanceId: string // 流程实例编号
  processInstanceName: string // 流程实例的名称
  startUser: UserSimpleBaseVO // 发起人
  createTime: Date // 抄送时间
  summary?: {
    key: string
    value: string
  }[] // 摘要
}

/** 流程实例的创建 Request VO */
export interface BpmProcessInstanceCreateReqVO {
  processDefinitionId: string // 流程定义的编号
  variables: Record<string, any> // 变量实例（动态表单）
  startUserSelectAssignees?: Record<string, number[]> // 发起人自选审批人
}

/** 流程实例的取消 Request VO */
export interface BpmProcessInstanceCancelReqVO {
  id: string // 流程实例的编号
  reason: string // 取消原因
}

/** 查询我发起的流程分页列表 */
export function getProcessInstanceMyPage(params: BpmProcessInstancePageReqVO) {
  return http.get<PageResult<BpmProcessInstanceRespVO>>('/bpm/process-instance/my-page', params)
}

/** 查询抄送我的流程分页列表 */
export function getProcessInstanceCopyPage(params: BpmProcessInstanceCopyPageReqVO) {
  return http.get<PageResult<BpmProcessInstanceCopyRespVO>>('/bpm/process-instance/copy/page', params)
}

/** 查询流程实例详情 */
export function getProcessInstance(id: string) {
  return http.get<BpmProcessInstanceRespVO>(`/bpm/process-instance/get?id=${id}`)
}

/** 获取审批详情 */
export function getApprovalDetail(params: BpmApprovalDetailReqVO) {
  return http.get<BpmApprovalDetailRespVO>('/bpm/process-instance/get-approval-detail', params)
}

/** 新增流程实例 */
export function createProcessInstance(data: BpmProcessInstanceCreateReqVO) {
  return http.post<string>('/bpm/process-instance/create', data)
}

/** 申请人取消流程实例 */
export function cancelProcessInstanceByStartUser(id: string, reason: string) {
  const data: BpmProcessInstanceCancelReqVO = { id, reason }
  return http.delete<boolean>('/bpm/process-instance/cancel-by-start-user', data)
}

/** 查询管理员流程实例分页 */
export function getProcessInstanceManagerPage(params: BpmProcessInstancePageReqVO) {
  return http.get<PageResult<BpmProcessInstanceRespVO>>('/bpm/process-instance/manager-page', params)
}

/** 管理员取消流程实例 */
export function cancelProcessInstanceByAdmin(id: string, reason: string) {
  const data: BpmProcessInstanceCancelReqVO = { id, reason }
  return http.delete<boolean>('/bpm/process-instance/cancel-by-admin', data)
}

/** 获取下一个节点审批人 */
export function getNextApprovalNodes(params: BpmApprovalDetailReqVO) {
  return http.get<BpmApprovalDetailActivityNode[]>('/bpm/process-instance/get-next-approval-nodes', params)
}
