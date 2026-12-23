/** 候选人策略枚举（用于审批节点、抄送节点） */
export enum BpmCandidateStrategyEnum {
  APPROVE_USER_SELECT = 34, // 审批人自选
  DEPT_LEADER = 21, // 部门的负责人
  DEPT_MEMBER = 20, // 部门成员
  EXPRESSION = 60, // 流程表达式
  FORM_DEPT_LEADER = 51, // 表单内部门负责人
  FORM_USER = 50, // 表单内用户字段
  MULTI_LEVEL_DEPT_LEADER = 23, // 连续多级部门的负责人
  POST = 22, // 指定岗位
  ROLE = 10, // 指定角色
  START_USER = 36, // 发起人自己
  START_USER_DEPT_LEADER = 37, // 发起人部门负责人
  START_USER_MULTI_LEVEL_DEPT_LEADER = 38, // 发起人连续多级部门的负责人
  START_USER_SELECT = 35, // 发起人自选
  USER = 30, // 指定用户
  USER_GROUP = 40, // 指定用户组
}

/**
 * 节点类型
 */
export enum BpmNodeTypeEnum {
  CHILD_PROCESS_NODE = 20, // 子流程节点
  CONDITION_BRANCH_NODE = 51, // 条件分支节点 (对应排他网关)
  CONDITION_NODE = 50, // 条件节点
  COPY_TASK_NODE = 12, // 抄送人节点
  DELAY_TIMER_NODE = 14, // 延迟器节点
  END_EVENT_NODE = 1, // 结束节点
  INCLUSIVE_BRANCH_NODE = 53, // 包容分支节点 (对应包容网关)
  PARALLEL_BRANCH_NODE = 52, // 并行分支节点 (对应并行网关)
  ROUTER_BRANCH_NODE = 54, // 路由分支节点
  START_USER_NODE = 10, // 发起人节点
  TRANSACTOR_NODE = 13, // 办理人节点
  TRIGGER_NODE = 15, // 触发器节点
  USER_TASK_NODE = 11, // 审批人节点
}

/**
 *  流程任务操作按钮
 */
export enum BpmTaskOperationButtonTypeEnum {
  COMMENT = 0, // 评论，前端操作，不参与后端按钮配置
  ADD_SIGN = 5, // 加签
  APPROVE = 1, // 通过
  COPY = 7, // 抄送
  DELEGATE = 4, // 委派
  DELETE_SIGN = 8, // 减签
  PROCESS_START_CANCEL = 9, // 流程发起人取消
  REJECT = 2, // 拒绝
  RETURN = 6, // 退回
  TRANSFER = 3, // 转办
}

/**
 * 任务状态枚举
 */
export enum BpmTaskStatusEnum {
  APPROVE = 2, // 审批通过
  APPROVING = 7, // 审批通过中
  CANCEL = 4, // 已取消
  NOT_START = -1, // 未开始
  REJECT = 3, // 审批不通过
  RETURN = 5, // 已退回
  RUNNING = 1, // 审批中
  SKIP = -2, // 跳过
  WAIT = 0, // 待审批
  WAIT_REVISION = 8, // 已退回，等待修改：修改人重新提交后，由审批人继续审批
}

/**
 * 节点 Id 枚举
 */
export enum BpmNodeIdEnum {
  END_EVENT_NODE_ID = 'EndEvent', // 结束节点 Id
  START_USER_NODE_ID = 'StartUserNode', // 发起人节点 Id
}

/**
 * 表单权限的枚举
 */
export enum BpmFieldPermissionType {
  NONE = '3', // 隐藏
  READ = '1', // 只读
  WRITE = '2', // 编辑
}

/**
 * 流程模型表单类型
 */
export const BpmModelFormType = {
  NORMAL: 10, // 流程表单
  CUSTOM: 20, // 业务表单
}

/**
 * 流程实例状态
 */
export const BpmProcessInstanceStatus = {
  NOT_START: -1, // 未开始
  RUNNING: 1, // 审批中
  APPROVE: 2, // 审批通过
  REJECT: 3, // 审批不通过
  CANCEL: 4, // 已取消
}

export const OPERATION_BUTTON_NAME = new Map<number, string>() // 审批操作按钮名称
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.COMMENT, '评论')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.APPROVE, '通过')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.REJECT, '拒绝')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.TRANSFER, '转办')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.DELEGATE, '委派')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.ADD_SIGN, '加签')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.RETURN, '退回')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.COPY, '抄送')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.DELETE_SIGN, '减签')
OPERATION_BUTTON_NAME.set(BpmTaskOperationButtonTypeEnum.PROCESS_START_CANCEL, '取消')

/**
 * 流程实例的变量枚举
 */
export enum ProcessVariableEnum {
  PROCESS_DEFINITION_NAME = 'PROCESS_DEFINITION_NAME', // 流程定义名称
  START_TIME = 'PROCESS_START_TIME', // 发起时间
  START_USER_ID = 'PROCESS_START_USER_ID', // 发起用户 ID
}

export const BPM_PROCESS_LISTENER_EXECUTION_EVENT_OPTIONS = [
  { label: '开始', value: 'start' },
  { label: '结束', value: 'end' },
] // 执行监听器事件选项

export const BPM_PROCESS_LISTENER_TASK_EVENT_OPTIONS = [
  { label: '创建', value: 'create' },
  { label: '指派', value: 'assignment' },
  { label: '完成', value: 'complete' },
  { label: '删除', value: 'delete' },
  { label: '更新', value: 'update' },
  { label: '超时', value: 'timeout' },
] // 任务监听器事件选项
