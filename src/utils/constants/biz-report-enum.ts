/** AJ 数据源权限码 */
export const AJ_DATA_SOURCE_PERMISSION = {
  QUERY: 'report:aj:data-source:query',
  DELETE: 'report:aj:data-source:delete',
} as const

/** AJ 数据集权限码 */
export const AJ_DATA_SET_PERMISSION = {
  QUERY: 'report:aj:data-set:query',
  CREATE: 'report:aj:data-set:create', // 新增、修改权限之一可测试预览
  UPDATE: 'report:aj:data-set:update',
  DELETE: 'report:aj:data-set:delete',
  COPY: 'report:aj:data-set:copy',
} as const

/** AJ 数据源连接项的输入框类型（AjDataSourceTypeRespVO.Field 的 inputType） */
export const AJ_DATA_SOURCE_INPUT_TYPE = {
  TEXT: 'text',
  PASSWORD: 'password',
  TEXTAREA: 'textarea',
} as const

/** AJ 报表类型取值；展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
export const AJ_REPORT_TYPE = {
  DASHBOARD: 'screen',
  EXCEL: 'excel',
  WORD: 'word',
  PDF: 'pdf',
  PRINT: 'print',
} as const

/** 数据报表（文档域）的类型：Excel、Word、PDF */
export const AJ_DOCUMENT_TYPES: string[] = [AJ_REPORT_TYPE.EXCEL, AJ_REPORT_TYPE.WORD, AJ_REPORT_TYPE.PDF]

/** 报表可见范围：0 全部；1 指定用户、角色（创建人始终可见） */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const

/** Excel 报表导出类型 */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'excel',
  PDF: 'pdf',
  WORD: 'word',
} as const

/** Excel 查看设置里查询参数的控件类型 */
export const AJ_EXCEL_PARAM_TYPE = {
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select',
} as const

/** AJ 报表权限码：查看具备 query、design 任一即可；design 只用于在管理后台打开设计器，移动端不编辑设计 */
export const AJ_PERMISSION = {
  // 文档域：Excel、Word、PDF 共用一组权限
  DOCUMENT: {
    query: 'report:aj:document:query',
    create: 'report:aj:document:create', // 新增、复制
    update: 'report:aj:document:update',
    delete: 'report:aj:document:delete',
    design: 'report:aj:document:design',
    share: 'report:aj:document:share',
  },
  // 大屏域
  DASHBOARD: {
    query: 'report:aj:dashboard:query',
    create: 'report:aj:dashboard:create',
    update: 'report:aj:dashboard:update',
    delete: 'report:aj:dashboard:delete',
    design: 'report:aj:dashboard:design',
    share: 'report:aj:dashboard:share',
  },
  // 打印域
  PRINT: {
    query: 'report:aj:print:query',
    create: 'report:aj:print:create', // 新增；复制另需查询或设计权限
    update: 'report:aj:print:update',
    delete: 'report:aj:print:delete',
    design: 'report:aj:print:design',
    share: 'report:aj:print:share',
  },
  // 分享管理
  SHARE: {
    query: 'report:aj:share:query',
    delay: 'report:aj:share:delay',
    delete: 'report:aj:share:delete',
  },
} as const
