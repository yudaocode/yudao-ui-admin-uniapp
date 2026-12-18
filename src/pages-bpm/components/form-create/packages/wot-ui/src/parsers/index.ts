import type { FormCreateRule } from '../../../../types/typing'
import { normalizeOptions } from '../../../core/src'
import card from './card'
import collapse from './collapse'
import group from './group'
import hidden from './hidden'
import row from './row'
import space from './space'
import table from './table'
import tabs from './tabs'

const OPTION_TYPES = new Set(['checkbox', 'radio', 'select'])
const LAYOUT_PARSERS = [row, table, card, group, tabs, collapse, space]

/** 解析规则列表，展开布局规则 */
export function parseRules(rules: FormCreateRule[] = []): FormCreateRule[] {
  return rules.flatMap((rule, index) => parseRuleNode(rule, String(index)))
}

/** 解析单条普通规则 */
export function parseRule(rule: FormCreateRule): FormCreateRule {
  return parseBaseRule(rule)
}

/** 解析规则节点，布局规则交给对应的布局解析器 */
function parseRuleNode(rule: FormCreateRule, indexPath: string): FormCreateRule[] {
  const layoutParser = LAYOUT_PARSERS.find(parser => parser.match(rule))
  if (layoutParser) {
    return layoutParser.render(rule, indexPath, parseRuleNode)
  }
  return [parseBaseRule(rule)]
}

/** 解析普通规则，补齐选项和多行文本类型 */
function parseBaseRule(rule: FormCreateRule): FormCreateRule {
  if (rule.type === hidden.name) {
    return hidden.parse(rule)
  }
  if (OPTION_TYPES.has(rule.type) && !rule.options?.length && rule.props?.options) {
    return {
      ...rule,
      options: normalizeOptions(rule.props.options),
    }
  }
  if (rule.type === 'textarea') {
    return {
      ...rule,
      props: {
        ...(rule.props || {}),
        type: 'textarea',
      },
    }
  }
  return rule
}

export default [hidden, row, table, card, group, tabs, collapse, space]
