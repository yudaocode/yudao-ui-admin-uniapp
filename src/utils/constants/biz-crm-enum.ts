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

/** 业绩目标对象类型 */
export enum PerformanceConfigObjectTypeEnum {
  DEPT = 2,
  USER = 3,
}

/** 客户限制配置类型 */
export enum LimitConfType {
  CUSTOMER_QUANTITY_LIMIT = 1,
  CUSTOMER_LOCK_LIMIT = 2,
}
