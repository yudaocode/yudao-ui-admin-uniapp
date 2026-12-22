import type { BpmProcessInstanceSummary, UserSimpleRespVO } from '@/api/bpm/process-instance'
import type { PageParam, PageResult } from '@/http/types'
import { http } from '@/http/http'

/** 流程任务分页 Request VO */
export interface BpmTaskPageReqVO extends PageParam {
  name?: string // 流程任务名
  category?: string // 流程分类
  processDefinitionKey?: string // 流程定义的标识
  status?: number // 审批状态，参见 BpmTaskStatusEnum 枚举
  createTime?: string[] // 创建时间
}

/** 流程任务所属的流程实例 */
export interface BpmTaskProcessInstance {
  id: string // 流程实例编号
  name: string // 流程实例名称
  createTime: Date // 提交时间
  processDefinitionId: string // 流程定义的编号
  summary?: BpmProcessInstanceSummary[] // 流程摘要
  startUser?: UserSimpleRespVO // 发起人的用户信息
}

/** 流程任务的操作按钮设置 */
export interface BpmTaskOperationButtonSetting {
  displayName: string // 按钮名称
  enable: boolean // 是否启用
}

/** 流程任务 Response VO */
export interface BpmTaskRespVO {
  id: string // 任务编号
  name: string // 任务名字
  status: number // 任务状态，参见 BpmTaskStatusEnum 枚举
  createTime: Date // 创建时间
  endTime?: Date // 结束时间
  durationInMillis?: number // 持续时间
  reason?: string // 审批理由
  signPicUrl?: string // 签名
  attachments?: string[] // 审批附件
  assigneeUser?: UserSimpleRespVO // 审核的用户信息
  ownerUser?: UserSimpleRespVO // 负责人的用户信息
  taskDefinitionKey?: string // 任务定义的标识
  processInstanceId?: string // 所属流程实例编号
  processInstance: BpmTaskProcessInstance // 所属流程实例
  parentTaskId?: string // 父任务编号
  reasonRequire?: boolean // 是否填写审批意见
  signEnable?: boolean // 是否需要签名
  formId?: number // 表单编号
  formName?: string // 表单名字
  formConf?: string // 表单的配置，JSON 字符串
  formFields?: string[] // 表单项的数组
  formVariables?: Record<string, any> // 提交的表单值
  buttonsSetting?: Record<number, BpmTaskOperationButtonSetting> // 操作按钮设置值
  children?: BpmTaskRespVO[] // 子任务列表（由加签生成）
  revisionId?: string // 退回修改的批次编号
  nodeType?: number // 节点类型，参见 BpmSimpleModelNodeTypeEnum 枚举
}

/** 通过流程任务 Request VO */
export interface BpmTaskApproveReqVO {
  id: string // 任务编号
  reason: string // 审批意见
  attachments?: string[] // 附件
  variables?: Record<string, any> // 变量实例（动态表单）
  signPicUrl?: string // 签名
  nextAssignees?: Record<string, number[]> // 下一个节点审批人
  revisionId?: string // 退回修改的批次编号，来自待办任务；任务退回修改过时必须传递
}

/** 不通过流程任务 Request VO */
export interface BpmTaskRejectReqVO {
  id: string // 任务编号
  reason: string // 审批意见
  attachments?: string[] // 附件
  revisionId?: string // 退回修改的批次编号，来自待办任务；任务退回修改过时必须传递
}

/** 退回修改后重新提交 Request VO */
export interface BpmTaskResubmitReqVO {
  taskId: string // 任务编号
  revisionId: string // 退回修改的批次编号，来自审批详情
  variables: Record<string, any> // 修改的表单变量，只能包含退回目标节点可编辑的字段
}

/** 委派流程任务 Request VO */
export interface BpmTaskDelegateReqVO {
  id: string // 任务编号
  delegateUserId: number // 被委派人编号
  reason: string // 委派原因
}

/** 转办流程任务 Request VO */
export interface BpmTaskTransferReqVO {
  id: string // 任务编号
  assigneeUserId: number // 新审批人的用户编号
  reason: string // 转办原因
}

/** 退回流程任务 Request VO */
export interface BpmTaskReturnReqVO {
  id: string // 任务编号
  targetTaskDefinitionKey: string // 退回到的任务 Key
  reason: string // 退回意见
}

/** 加签流程任务 Request VO */
export interface BpmTaskSignCreateReqVO {
  id: string // 需要加签的任务编号
  type: string // 加签类型，参见 BpmTaskSignTypeEnum 枚举
  userIds: number[] // 加签的用户编号
  reason: string // 加签原因
}

/** 减签流程任务 Request VO */
export interface BpmTaskSignDeleteReqVO {
  id: string // 被减签的任务编号
  reason: string // 减签原因
}

/** 抄送流程任务 Request VO */
export interface BpmTaskCopyReqVO {
  id: string // 任务编号
  copyUserIds: number[] // 抄送的用户编号数组
  reason: string // 抄送意见
}

/** 查询待办任务分页 */
export function getTaskTodoPage(params: BpmTaskPageReqVO) {
  return http.get<PageResult<BpmTaskRespVO>>('/bpm/task/todo-page', params)
}

/** 查询退回修改中的任务分页（待我修改） */
export function getTaskRevisionPage(params: BpmTaskPageReqVO) {
  return http.get<PageResult<BpmTaskRespVO>>('/bpm/task/revision-page', params)
}

/** 退回修改后重新提交 */
export function resubmitTask(data: BpmTaskResubmitReqVO) {
  return http.put<boolean>('/bpm/task/resubmit', data)
}

/** 查询已办任务分页 */
export function getTaskDonePage(params: BpmTaskPageReqVO) {
  return http.get<PageResult<BpmTaskRespVO>>('/bpm/task/done-page', params)
}

/** 通过任务 */
export function approveTask(data: BpmTaskApproveReqVO) {
  return http.put<boolean>('/bpm/task/approve', data)
}

/** 不通过任务 */
export function rejectTask(data: BpmTaskRejectReqVO) {
  return http.put<boolean>('/bpm/task/reject', data)
}

/** 查询指定流程实例的任务列表 */
export function getTaskListByProcessInstanceId(processInstanceId: string) {
  return http.get<BpmTaskRespVO[]>(`/bpm/task/list-by-process-instance-id?processInstanceId=${processInstanceId}`)
}

/** 查询全部任务分页 */
export function getTaskManagerPage(params: BpmTaskPageReqVO) {
  return http.get<PageResult<BpmTaskRespVO>>('/bpm/task/manager-page', params)
}

/** 委派任务 */
export function delegateTask(data: BpmTaskDelegateReqVO) {
  return http.put<boolean>('/bpm/task/delegate', data)
}

/** 转派任务 */
export function transferTask(data: BpmTaskTransferReqVO) {
  return http.put<boolean>('/bpm/task/transfer', data)
}

/** 退回任务 */
export function returnTask(data: BpmTaskReturnReqVO) {
  return http.put<boolean>('/bpm/task/return', data)
}

/** 查询所有可退回的节点（后端只返回 name、taskDefinitionKey） */
export function getTaskListByReturn(id: string) {
  return http.get<BpmTaskRespVO[]>(`/bpm/task/list-by-return?id=${id}`)
}

/** 加签任务 */
export function createSignTask(data: BpmTaskSignCreateReqVO) {
  return http.put<boolean>('/bpm/task/create-sign', data)
}

/** 减签任务 */
export function deleteSignTask(data: BpmTaskSignDeleteReqVO) {
  return http.delete<boolean>('/bpm/task/delete-sign', data)
}

/** 抄送任务 */
export function copyTask(data: BpmTaskCopyReqVO) {
  return http.put<boolean>('/bpm/task/copy', data)
}

/** 撤回任务 */
export function withdrawTask(taskId: string) {
  return http.put<boolean>('/bpm/task/withdraw', undefined, { taskId })
}
