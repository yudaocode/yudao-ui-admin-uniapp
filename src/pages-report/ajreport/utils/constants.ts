/** 报表编码允许的字符：英文字母、数字、下划线 */
export const AJ_CODE_PATTERN = /^\w+$/

/** 打印模板编码允许的字符：字母、数字、下划线、点、短横线 */
export const AJ_PRINT_CODE_PATTERN = /^[\w.-]+$/

/** 设计器边界说明：各设计器是桌面浏览器应用，移动端不提供编辑 */
export const AJ_DESIGNER_REASON = '设计器依赖桌面浏览器的画布与拖拽编辑，移动端不提供设计，建议在电脑上操作'
