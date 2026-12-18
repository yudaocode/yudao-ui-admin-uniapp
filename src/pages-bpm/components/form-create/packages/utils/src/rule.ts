import type { FormCreateRule } from '../../../types/typing'

/**
 * 获得组件规则的子规则
 *
 * @param rule 组件规则
 * @param includeSubFormRule 是否展开子表单的 props.rule；渲染时子表单自行渲染子字段，不展开
 */
export function getRuleChildren(rule: FormCreateRule, includeSubFormRule = false): FormCreateRule[] {
  return normalizeChildRules(getChildSource(rule, includeSubFormRule), includeSubFormRule)
}

/** 获得规则的子规则来源 */
function getChildSource(rule: FormCreateRule, includeSubFormRule: boolean): unknown {
  return rule.children
    || rule.props?.children
    || (includeSubFormRule ? rule.props?.rule : undefined)
    || rule.props?.rows
    || rule.props?.columns
}

/** 把子规则来源展开为规则数组 */
function normalizeChildRules(children: unknown, includeSubFormRule: boolean): FormCreateRule[] {
  if (!children) {
    return []
  }
  if (Array.isArray(children)) {
    return children.flatMap(item => normalizeChildRules(item, includeSubFormRule))
  }
  if (typeof children !== 'object') {
    return []
  }
  const child = children as FormCreateRule
  if (child.type || child.field) {
    return [child]
  }
  return normalizeChildRules(getChildSource(child, includeSubFormRule), includeSubFormRule)
}
