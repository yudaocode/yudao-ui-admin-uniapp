/** AJ 报表类型取值，与后端 AjReportTypeEnum 一致；展示用字典 DICT_TYPE.REPORT_AJ_REPORT_TYPE */
export const AJ_REPORT_TYPE = {
  DASHBOARD: 'screen',
  EXCEL: 'excel',
  WORD: 'word',
  PDF: 'pdf',
  PRINT: 'print',
} as const

/** 数据报表（文档域）的类型：Excel、Word、PDF */
export const AJ_DOCUMENT_TYPES: string[] = [AJ_REPORT_TYPE.EXCEL, AJ_REPORT_TYPE.WORD, AJ_REPORT_TYPE.PDF]

/** Excel 报表导出类型，与后端 AjExcelExportTypeEnum 一致 */
export const AJ_EXCEL_EXPORT_TYPE = {
  EXCEL: 'excel',
  PDF: 'pdf',
  WORD: 'word',
} as const

/** 查看权限：与后端看表、取数接口的 hasAnyPermissions(query, design) 一致 */
export const AJ_VIEW_PERMISSIONS = {
  DOCUMENT: ['report:aj:document:query', 'report:aj:document:design'],
  DASHBOARD: ['report:aj:dashboard:query', 'report:aj:dashboard:design'],
  PRINT: ['report:aj:print:query', 'report:aj:print:design'],
}

/** 设计权限：只用于在管理后台打开设计器，移动端不编辑设计 */
export const AJ_DESIGN_PERMISSIONS = {
  DOCUMENT: ['report:aj:document:design'],
  DASHBOARD: ['report:aj:dashboard:design'],
  PRINT: ['report:aj:print:design'],
}

/** 管理权限：与后端各接口的 @PreAuthorize 一致；分享在后端按报表类型校验 */
export const AJ_MANAGE_PERMISSIONS = {
  DOCUMENT: {
    create: 'report:aj:document:create', // 新增、复制
    update: 'report:aj:document:update',
    delete: 'report:aj:document:delete',
    share: 'report:aj:document:share',
  },
  DASHBOARD: {
    create: 'report:aj:dashboard:create',
    update: 'report:aj:dashboard:update',
    delete: 'report:aj:dashboard:delete',
    share: 'report:aj:dashboard:share',
  },
  PRINT: {
    create: 'report:aj:print:create', // 新增；复制另需查询或设计权限
    update: 'report:aj:print:update',
    delete: 'report:aj:print:delete',
    share: 'report:aj:print:share',
  },
}

/** 分享管理权限 */
export const AJ_SHARE_PERMISSIONS = {
  QUERY: 'report:aj:share:query',
  DELAY: 'report:aj:share:delay',
  DELETE: 'report:aj:share:delete',
}

/** 数据源、数据集权限：与后端 AjDataSourceController、AjDataSetController 一致 */
export const AJ_DATA_PERMISSIONS = {
  SOURCE_QUERY: 'report:aj:data-source:query',
  SOURCE_DELETE: 'report:aj:data-source:delete',
  SET_QUERY: 'report:aj:data-set:query',
  SET_CREATE: 'report:aj:data-set:create', // 新增、修改权限之一可测试预览
  SET_UPDATE: 'report:aj:data-set:update',
  SET_DELETE: 'report:aj:data-set:delete',
  SET_COPY: 'report:aj:data-set:copy',
}

/** 数据源连接项的输入框类型，与后端 AjDataSourceTypeRespVO.Field 的 inputType 一致 */
export const AJ_DATA_SOURCE_INPUT_TYPE = {
  TEXT: 'text',
  PASSWORD: 'password',
  TEXTAREA: 'textarea',
} as const

/** 报表可见范围，与后端 AjReportViewScopeEnum 一致：指定时创建人始终可见 */
export const AJ_VIEW_SCOPE = { ALL: 0, SPECIFIED: 1 } as const

/** 报表编码允许的字符：英文字母、数字、下划线（同 Vue3 AJ_CODE_PATTERN） */
export const AJ_CODE_PATTERN = /^\w+$/

/** 打印模板编码允许的字符：字母、数字、下划线、点、短横线（同后端 AjPrintSaveReqVO） */
export const AJ_PRINT_CODE_PATTERN = /^[\w.-]+$/

/** Excel 查看设置里查询参数的控件类型，与 Vue3 AJ_EXCEL_PARAM_TYPE 一致 */
export const AJ_EXCEL_PARAM_TYPE = {
  TEXT: 'text',
  NUMBER: 'number',
  DATE: 'date',
  DATETIME: 'datetime',
  SELECT: 'select',
} as const

/** 设计器边界说明：各设计器是桌面浏览器应用，移动端不提供编辑 */
export const AJ_DESIGNER_REASON = '设计器依赖桌面浏览器的画布与拖拽编辑，移动端不提供设计，建议在电脑上操作'
