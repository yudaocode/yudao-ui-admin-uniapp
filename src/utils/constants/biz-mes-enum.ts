/** MES 点检保养方案状态 */
export const MesDvCheckPlanStatusEnum = {
  PREPARE: 0, // 草稿
  ENABLED: 1, // 已启用
} as const

/** MES 点检保养项目类型 */
export const MesDvSubjectTypeEnum = {
  CHECK: 1, // 点检
  MAINTENANCE: 2, // 保养
} as const

/** MES 设备点检记录状态 */
export const MesDvCheckRecordStatusEnum = {
  DRAFT: 10, // 草稿
  FINISHED: 20, // 已完成
} as const

/** MES 设备保养记录状态 */
export const MesDvMaintenRecordStatusEnum = {
  PREPARE: 0, // 草稿
  SUBMITTED: 4, // 已提交
} as const

/** MES 设备保养明细结果 */
export const MesDvMaintenStatusEnum = {
  NORMAL: 1, // 正常
  ABNORMAL: 0, // 异常
} as const

/** MES 设备点检结果 */
export const MesDvCheckResultEnum = {
  NORMAL: 1, // 正常
  ABNORMAL: 2, // 异常
} as const

/** MES 设备状态 */
export const MesDvMachineryStatusEnum = {
  STOP: 1, // 停机
} as const

/** MES 维修工单状态 */
export const MesDvRepairStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 维修中
  APPROVING: 2, // 待验收
  FINISHED: 4, // 已确认（终态）
} as const

/** MES 维修结果 */
export const MesDvRepairResultEnum = {
  PASS: 1, // 通过
  FAIL: 2, // 不通过
} as const

/** MES 工单类型 */
export const MesProWorkOrderTypeEnum = {
  SELF: 1, // 自行生产
  OUTSOURCE: 2, // 代工
  PURCHASE: 3, // 采购
} as const

/** MES 工单来源类型 */
export const MesProWorkOrderSourceTypeEnum = {
  ORDER: 1, // 客户订单
  STORE: 2, // 库存备货
} as const

/** MES 生产工单状态 */
export const MesProWorkOrderStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 已确认
  FINISHED: 2, // 已完成
  CANCELED: 3, // 已取消
} as const

/** MES 生产任务状态 */
export const MesProTaskStatusEnum = {
  PREPARE: 0, // 草稿
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 工作记录类型 */
export const MesProWorkRecordTypeEnum = {
  CLOCK_IN: 1, // 上工
  CLOCK_OUT: 2, // 下工
} as const

/** MES 工序关系类型 */
export const MesProLinkTypeEnum = {
  START_START: 0, // 开始-开始
  FINISH_FINISH: 1, // 结束-结束
  START_FINISH: 2, // 开始-结束
  FINISH_START: 3, // 结束-开始
} as const

/** MES 生产流转卡状态 */
export const MesProCardStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 已确认
  FINISHED: 2, // 已完成
  CANCELED: 3, // 已取消
} as const

/** MES 生产报工状态 */
export const MesProFeedbackStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 审批中
  UNCHECK: 3, // 待检验
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 安灯级别 */
export const MesProAndonLevelEnum = {
  LEVEL1: 1, // 一级
  LEVEL2: 2, // 二级
  LEVEL3: 3, // 三级
} as const

/** MES 安灯处置状态 */
export const MesProAndonStatusEnum = {
  ACTIVE: 0, // 未处置
  HANDLED: 1, // 已处置
} as const

/** MES 到货通知单状态 */
export const MesWmArrivalNoticeStatusEnum = {
  PREPARE: 0, // 草稿
  PENDING_QC: 2, // 待质检
  PENDING_RECEIPT: 3, // 待入库
  FINISHED: 4, // 已完成
} as const

/** MES 采购入库单状态 */
export const MesWmItemReceiptStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 待上架
  APPROVED: 3, // 待执行入库
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 产品入库单状态 */
export const MesWmProductReceiptStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 待上架
  APPROVED: 3, // 待执行入库
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 生产领料出库单状态 */
export const MesWmProductIssueStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 待拣货
  APPROVED: 3, // 待执行领出
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 外协发料单状态 */
export const MesWmOutsourceIssueStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 待拣货
  APPROVED: 3, // 待执行出库
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 外协入库单状态 */
export const MesWmOutsourceReceiptStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 待检验
  APPROVING: 2, // 待上架
  APPROVED: 3, // 待执行入库
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 生产退料单状态 */
export const MesWmReturnIssueStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 待检验
  APPROVING: 2, // 待上架
  APPROVED: 3, // 待执行退料
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 供应商退货单状态 */
export const MesWmReturnVendorStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 待拣货
  APPROVED: 3, // 待执行退货
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 发货通知单状态 */
export const MesWmSalesNoticeStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVED: 3, // 待出库
} as const

/** MES 销售出库单状态 */
export const MesWmProductSalesStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 待检测
  APPROVING: 2, // 待拣货
  SHIPPING: 10, // 待填写运单
  APPROVED: 3, // 待执行出库
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 销售退货单状态 */
export const MesWmReturnSalesStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 待检验
  APPROVING: 2, // 待执行
  APPROVED: 3, // 待上架
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 杂项出库单状态 */
export const MesWmMiscIssueStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVED: 3, // 待执行出库
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 杂项入库单状态 */
export const MesWmMiscReceiptStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVED: 3, // 已审批
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 转移单状态 */
export const MesWmTransferStatusEnum = {
  PREPARE: 0, // 草稿
  UNCONFIRMED: 1, // 待确认
  APPROVING: 2, // 待上架
  APPROVED: 3, // 待执行
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const

/** MES 装箱单状态 */
export const MesWmPackageStatusEnum = {
  PREPARE: 0, // 草稿
  FINISHED: 4, // 已完成
} as const

/** MES 质检单状态 */
export const MesQcStatusEnum = {
  DRAFT: 0, // 草稿
} as const

/** MES 质检类型 */
export const MesQcTypeEnum = {
  IQC: 1, // 来料检验
  IPQC: 2, // 过程检验
  OQC: 3, // 出货检验
  RQC: 4, // 退货检验
} as const

/** MES 质检来源单据类型 */
export const MesQcSourceDocTypeEnum = {
  RETURN_ISSUE: 116, // 生产退料单
  RETURN_SALES: 119, // 销售退货单
} as const

/** MES 工具状态 */
export const MesToolStatusEnum = {
  STORE: 1, // 在库
} as const

/** MES 保养类型 */
export const MesMaintenTypeEnum = {
  REGULAR: 1, // 定期维护
  USAGE: 2, // 按使用次数维护
} as const

/** MES 排班计划状态 */
export const MesCalPlanStatusEnum = {
  PREPARE: 0, // 草稿
  CONFIRMED: 1, // 已确认
} as const

/** MES 假期类型 */
export const MesCalHolidayTypeEnum = {
  WORKDAY: 1, // 工作日
  HOLIDAY: 2, // 节假日
} as const

/** MES 轮班方式 */
export const MesCalShiftTypeEnum = {
  SINGLE: 1, // 单白班
  THREE: 3, // 三班倒
} as const

/** MES 倒班方式 */
export const MesCalShiftMethodEnum = {
  DAY: 4, // 按天
} as const

/** MES 盘点类型 */
export const MesWmStockTakingTypeEnum = {
  STATIC: 1, // 静态盘点
  DYNAMIC: 2, // 动态盘点
} as const

/** MES 盘点方案参数类型 */
export const MesWmStockTakingParamTypeEnum = {
  WAREHOUSE: 102, // 仓库
  LOCATION: 103, // 库区
  AREA: 104, // 库位
  ITEM: 600, // 物料
  BATCH: 107, // 批次
  QUALITY_STATUS: 900, // 质量状态
} as const

/** MES 条码业务类型 */
export const BarcodeBizTypeEnum = {
  WAREHOUSE: 102, // 仓库
  LOCATION: 103, // 库区
  AREA: 104, // 库位
  PACKAGE: 105, // 装箱单
  STOCK: 106, // 库存
  BATCH: 107, // 批次
  SN: 109, // SN 码
  PROCARD: 300, // 流转卡
  WORKORDER: 301, // 工单
  TRANSORDER: 302, // 流转单
  TASK: 303, // 生产任务
  MACHINERY: 400, // 设备
  TOOL: 500, // 工具
  ITEM: 600, // 物料
  VENDOR: 601, // 供应商
  WORKSTATION: 602, // 工作站
  WORKSHOP: 603, // 车间
  USER: 604, // 人员
  CLIENT: 605, // 客户
} as const

/** MES 编码规则分段类型 */
export const MesAutoCodePartTypeEnum = {
  INPUT_CHAR: 1, // 输入字符
  DATE: 2, // 当前日期
  FIXED_CHAR: 3, // 固定字符
  SERIAL_NUMBER: 4, // 流水号
} as const

/** MES 自动编码规则 Code */
export const MesAutoCodeRuleCode = {
  CAL_PLAN_CODE: 'CAL_PLAN_CODE', // 排班计划编码
  CAL_TEAM_CODE: 'CAL_TEAM_CODE', // 班组编码
  DV_MACHINERY_CODE: 'DV_MACHINERY_CODE', // 设备编码
  DV_CHECK_PLAN_CODE: 'DV_CHECK_PLAN_CODE', // 点检保养方案编码
  DV_SUBJECT_CODE: 'DV_SUBJECT_CODE', // 点检保养项目编码
  DV_REPAIR_CODE: 'DV_REPAIR_CODE', // 维修单编码
  WM_ARRIVAL_NOTICE_CODE: 'WM_ARRIVAL_NOTICE_CODE', // 到货通知单编码
  WM_ITEM_RECEIPT_CODE: 'WM_ITEM_RECEIPT_CODE', // 采购入库单编码
  PRODUCTRECPT_CODE: 'PRODUCTRECPT_CODE', // 产品入库单编码
  WM_PRODUCT_ISSUE_CODE: 'WM_PRODUCT_ISSUE_CODE', // 生产领料出库单编码
  WM_OUTSOURCE_ISSUE_CODE: 'WM_OUTSOURCE_ISSUE_CODE', // 外协发料单编码
  WM_OUTSOURCE_RECEIPT_CODE: 'WM_OUTSOURCE_RECEIPT_CODE', // 外协入库单编码
  WM_RETURN_ISSUE_CODE: 'WM_RETURN_ISSUE_CODE', // 生产退料单编码
  WM_RETURN_VENDOR_CODE: 'WM_RETURN_VENDOR_CODE', // 采购退货单编码
  WM_SALES_NOTICE_CODE: 'WM_SALES_NOTICE_CODE', // 发货通知单编码
  WM_PRODUCT_SALES_CODE: 'WM_PRODUCT_SALES_CODE', // 销售出库单编码
  WM_RETURN_SALES_CODE: 'WM_RETURN_SALES_CODE', // 销售退货单编码
  WM_MISC_ISSUE_CODE: 'WM_MISC_ISSUE_CODE', // 杂项出库单编码
  WM_MISC_RECEIPT_CODE: 'WM_MISC_RECEIPT_CODE', // 杂项入库单编码
  WM_PACKAGE_CODE: 'WM_PACKAGE_CODE', // 装箱单编码
  WM_STOCK_TAKING_PLAN_CODE: 'WM_STOCK_TAKING_PLAN_CODE', // 盘点方案编码
  WM_STOCK_TAKING_CODE: 'WM_STOCK_TAKING_CODE', // 盘点任务编码
  WM_WAREHOUSE_CODE: 'WM_WAREHOUSE_CODE', // 仓库编码
  WM_LOCATION_CODE: 'WM_LOCATION_CODE', // 库区编码
  WM_AREA_CODE: 'WM_AREA_CODE', // 库位编码
  TRANSFER_CODE: 'TRANSFER_CODE', // 转移调拨单编码
  PRO_WORK_ORDER_CODE: 'PRO_WORK_ORDER_CODE', // 生产工单编码
  PRO_PROCESS_CODE: 'PRO_PROCESS_CODE', // 工序编码
  PRO_ROUTE_CODE: 'PRO_ROUTE_CODE', // 工艺路线编码
  PRO_FEEDBACK_CODE: 'PRO_FEEDBACK_CODE', // 生产报工单编码
  PRO_CARD_CODE: 'PRO_CARD_CODE', // 流转卡编码
  QC_DEFECT_CODE: 'QC_DEFECT_CODE', // 缺陷类型编码
  QC_INDICATOR_CODE: 'QC_INDICATOR_CODE', // 检测项编码
  QC_INDICATOR_RESULT_CODE: 'QC_INDICATOR_RESULT_CODE', // 样品检验结果编码
  QC_TEMPLATE_CODE: 'QC_TEMPLATE_CODE', // 质检方案编码
  QC_IQC_CODE: 'QC_IQC_CODE', // 来料检验单编码
  QC_IPQC_CODE: 'QC_IPQC_CODE', // 过程检验单编码
  QC_OQC_CODE: 'QC_OQC_CODE', // 出货检验单编码
  QC_RQC_CODE: 'QC_RQC_CODE', // 退货检验单编码
  TM_TOOL_CODE: 'TM_TOOL_CODE', // 工具编码
  TM_TOOL_TYPE_CODE: 'TM_TOOL_TYPE_CODE', // 工具类型编码
} as const

/** MES 质检结果值类型 */
export const MesQcResultValueTypeEnum = {
  FLOAT: 1, // 浮点
  INTEGER: 2, // 整数
  TEXT: 3, // 文本
  DICT: 4, // 字典
  FILE: 5, // 文件
} as const

/** MES 盘点任务状态 */
export const MesWmStockTakingTaskStatusEnum = {
  PREPARE: 0, // 草稿
  APPROVING: 2, // 审批中
  FINISHED: 4, // 已完成
  CANCELED: 5, // 已取消
} as const
