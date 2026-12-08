import { http } from '@/http/http'

/** MES 编码生成 Request VO */
export interface MesMdAutoCodeGenerateReqVO {
  ruleCode: string // 规则编码
  inputChar?: string // 输入字符
}

/** 生成编码（后端返回 CommonResult<String>） */
export function generateAutoCode(ruleCode: string, inputChar?: string) {
  return http.post<string>(`/mes/md/auto-code-record/generate`, { ruleCode, inputChar })
}
