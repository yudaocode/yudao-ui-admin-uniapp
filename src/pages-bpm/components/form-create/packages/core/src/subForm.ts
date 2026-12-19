import type { FormCreateRule, NormalizedFormCreateRule } from '../../../types/typing'
import { isSubFormTypeName } from './registry'
import { normalizeRules } from './utils'

export type ParseSubFormRules = (rules: FormCreateRule[]) => FormCreateRule[]

interface GetSubFormRulesOptions {
  createColumnTitleRule?: (column: Record<string, any>, index: number) => FormCreateRule | undefined
}

const MAX_EXTRACT_DEPTH = 30

/** 是否为子表单规则 */
export function isSubFormRule(rule: FormCreateRule) {
  return isSubFormTypeName(rule.type)
}

/** 获得子表单的子字段规则，表格表单含各列规则 */
export function getSubFormRules(rule: FormCreateRule, options: GetSubFormRulesOptions = {}): FormCreateRule[] {
  const children = pickFirstRuleSource(rule.props?.rule, rule.children)
  if (children) {
    return extractSubFormRules(children)
  }
  if (Array.isArray(rule.props?.columns)) {
    return rule.props.columns.flatMap((column: Record<string, any>, index: number) => {
      const rules = getSubFormColumnRules(column)
      const titleRule = options.createColumnTitleRule?.(column, index)
      return titleRule ? [titleRule, ...rules] : rules
    })
  }
  return []
}

/** 获得规范化后的子表单子字段规则 */
export function normalizeSubFormRules(
  rule: FormCreateRule,
  parseRules: ParseSubFormRules = rules => rules,
  options?: GetSubFormRulesOptions,
): NormalizedFormCreateRule[] {
  return normalizeRules(parseRules(getSubFormRules(rule, options)))
}

/** 获得表格表单单列的规则 */
export function getSubFormColumnRules(column: Record<string, any>): FormCreateRule[] {
  const rules = pickFirstRuleSource(column.rule, column.rules, column.children, column.props?.rule, column.props?.children)
  return extractSubFormRules(rules)
}

/** 取第一个非空的规则来源 */
function pickFirstRuleSource(...sources: unknown[]) {
  for (const source of sources) {
    if (Array.isArray(source)) {
      if (source.length > 0) {
        return source
      }
      continue
    }
    if (source && typeof source === 'object') {
      return source
    }
  }
  return undefined
}

/** 提取子表单规则，防止循环引用和过深递归 */
function extractSubFormRules(rules: unknown, depth = 0, visited = new WeakSet<object>()): FormCreateRule[] {
  if (!rules) {
    return []
  }
  if (depth > MAX_EXTRACT_DEPTH) {
    return []
  }
  let target: object | undefined
  if (typeof rules === 'object') {
    target = rules as object
    if (visited.has(target)) {
      return []
    }
    visited.add(target)
  }
  const result = extractSubFormRulesSource(rules, depth, visited)
  if (target) {
    visited.delete(target)
  }
  return result
}

/** 从数组或对象中提取规则 */
function extractSubFormRulesSource(rules: unknown, depth: number, visited: WeakSet<object>): FormCreateRule[] {
  if (Array.isArray(rules)) {
    return rules.flatMap(item => extractSubFormRules(item, depth + 1, visited))
  }
  if (typeof rules !== 'object') {
    return []
  }
  const rule = rules as FormCreateRule
  if (rule.type || rule.field) {
    return [rule]
  }
  return extractSubFormRules(
    pickFirstRuleSource(rule.children, rule.props?.children, rule.props?.rule),
    depth + 1,
    visited,
  )
}
