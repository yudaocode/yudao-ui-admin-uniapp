import type { IotSceneRuleAction, IotSceneRuleTrigger, IotSceneRuleTriggerCondition } from '@/api/iot/rule/scene'
import { isEmptyValue } from '@/utils/is'
import { IotRuleSceneActionTypeEnum, IotRuleSceneTriggerConditionParameterOperatorEnum, IotRuleSceneTriggerConditionTypeEnum, IotRuleSceneTriggerTimeOperatorEnum, IotRuleSceneTriggerTypeEnum, isDeviceTrigger } from '@/utils/constants'

/** 是否为范围比较操作符 */
export function isRangeOperator(operator?: string) {
  return operator === IotRuleSceneTriggerConditionParameterOperatorEnum.BETWEEN.value
    || operator === IotRuleSceneTriggerConditionParameterOperatorEnum.NOT_BETWEEN.value
}

/** 范围比较必须填写两个边界值 */
function isRangeValueComplete(value?: string) {
  const parts = (value ?? '').split(',')
  return parts.length === 2 && parts.every(part => part.trim() !== '')
}

/** 执行器参数是否为空（空字符串 / 空对象视为空） */
export function isActionParamsEmpty(params?: string) {
  if (!params || !String(params).trim()) {
    return true
  }
  try {
    const parsed = JSON.parse(String(params))
    if (typeof parsed === 'object' && parsed !== null && !Array.isArray(parsed)) {
      return Object.keys(parsed).length === 0
    }
  } catch {
    return false
  }
  return false
}

/** Quartz 秒、分、时、日、月、周的取值配置（周 SUN=1 ~ SAT=7），第 7 段年份不限取值 */
const QUARTZ_FIELD_CONFIGS: { min: number, max: number, names?: Record<string, number> }[] = [
  { min: 0, max: 59 },
  { min: 0, max: 59 },
  { min: 0, max: 23 },
  { min: 1, max: 31 },
  { min: 1, max: 12, names: toQuartzNames(['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']) },
  { min: 1, max: 7, names: toQuartzNames(['SUN', 'MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT']) },
]

/** 英文名称按顺序映射为从 1 开始的取值 */
function toQuartzNames(names: string[]) {
  return Object.fromEntries(names.map((name, i) => [name, i + 1]))
}

const QUARTZ_DAY_OF_MONTH = 3
const QUARTZ_DAY_OF_WEEK = 5

/**
 * BMP 内各组 Unicode 十进制数字（Nd）中 0 的编码，每组 0-9 连续，含全角数字 0xFF10。
 * 小程序构建目标为 es6，旧引擎不支持 \p{Nd}，因此按表判断
 */
const QUARTZ_DIGIT_ZEROS = '30 660 6F0 7C0 966 9E6 A66 AE6 B66 BE6 C66 CE6 D66 DE6 E50 ED0 F20 1040 1090 17E0 1810 1946 19D0 1A80 1A90 1B50 1BB0 1C40 1C50 A620 A8D0 A900 A9D0 A9F0 AA50 ABF0 FF10'
  .split(' ')
  .map(hex => Number.parseInt(hex, 16))

/** 单个字符的十进制数值，非 Unicode 十进制数字返回 -1（同 Java Character.digit） */
function quartzDigit(char: string | undefined) {
  const code = char ? char.charCodeAt(0) : -1
  const zero = QUARTZ_DIGIT_ZEROS.find(item => code >= item && code <= item + 9)
  return zero === undefined ? -1 : code - zero
}

/** 开头的数字串：首字符可为任意 Unicode 十进制数字，其后为 ASCII 数字 */
function leadingQuartzNumber(text: string) {
  return quartzDigit(text[0]) < 0 ? undefined : text[0] + /^\d*/.exec(text.slice(1))![0]
}

/** 按 Java Integer.parseInt 解析整数（同 Java 接受全角等 BMP 内的 Unicode 十进制数字） */
function parseQuartzInt(text: string): number {
  const negative = text.startsWith('-')
  const digits = text.replace(/^[+-]/, '')
  let value = 0
  for (let i = 0; i < digits.length; i++) {
    const digit = quartzDigit(digits[i])
    if (digit < 0) {
      throw new Error(`非法数字：${text}`)
    }
    value = value * 10 + digit
  }
  if (!digits || value > 2_147_483_647 + (negative ? 1 : 0)) {
    throw new Error(`非法数字：${text}`)
  }
  return negative ? -value : value
}

/** 同 Java String.trim：去掉首尾编码不大于空格的字符 */
function trimQuartzField(field: string) {
  let start = 0
  let end = field.length
  while (start < end && field.codePointAt(start)! <= 32) start++
  while (end > start && field.codePointAt(end - 1)! <= 32) end--
  return field.slice(start, end)
}

/** 校验 # 后的第几周（1-5） */
function checkQuartzNth(text: string) {
  const nth = parseQuartzInt(text)
  if (nth < 1 || nth > 5) {
    throw new Error('# 后须为 1-5')
  }
}

/** 校验步长上限，年份不限 */
function checkQuartzIncrement(increment: number, type: number) {
  const config = QUARTZ_FIELD_CONFIGS[type]
  if (config && increment > config.max) {
    throw new Error(`步长超出范围：${increment}`)
  }
}

/** 校验取值范围；年份区间（步长 > 0）不能倒序 */
function checkQuartzRange(value: number, end: number, increment: number, type: number) {
  const config = QUARTZ_FIELD_CONFIGS[type]
  if (config) {
    if (value < config.min || value > config.max || end > config.max) {
      throw new Error(`取值超出范围：${value}`)
    }
  } else if (increment > 0 && (end === -1 ? new Date().getFullYear() + 100 : end) < value) {
    throw new Error('起始年份须小于结束年份')
  }
}

/** 校验数字开头的片段，与 Quartz checkNext 一致 */
function checkQuartzNumber(text: string, type: number) {
  const head = /^\d+/.exec(text)![0]
  const value = parseQuartzInt(head)
  const rest = text.slice(head.length)
  switch (rest[0]) {
    case '-': {
      const end = leadingQuartzNumber(rest.slice(1))
      if (!end) {
        throw new Error('- 后须为数字')
      }
      const after = rest.slice(1 + end.length)
      const endStep = leadingQuartzNumber(after.slice(1))
      if (after[0] === '/' && !endStep) {
        throw new Error('/ 后须为数字')
      }
      checkQuartzRange(value, parseQuartzInt(end), after[0] === '/' ? parseQuartzInt(endStep!) : 1, type)
      return
    }
    case '#': {
      if (type !== QUARTZ_DAY_OF_WEEK) {
        throw new Error('# 仅用于周')
      }
      checkQuartzNth(rest.slice(1))
      return
    }
    case '/': {
      // Quartz 对一位步长后紧跟的其它字符报错，多位步长后的字符忽略
      const step = leadingQuartzNumber(rest.slice(1))
      if (!step || (step.length === 1 && rest.length > 2)) {
        throw new Error('/ 后须为数字')
      }
      const increment = parseQuartzInt(step)
      checkQuartzIncrement(increment, type)
      checkQuartzRange(value, -1, increment, type)
      return
    }
    case 'L': {
      if (type !== QUARTZ_DAY_OF_WEEK || value < 1 || value > 7) {
        throw new Error('L 不能用于此处')
      }
      return
    }
    case 'W': {
      if (type !== QUARTZ_DAY_OF_MONTH || value > 31) {
        throw new Error('W 不能用于此处')
      }
      return
    }
    case undefined: {
      checkQuartzRange(value, -1, -1, type)
      return
    }
    default: {
      // Quartz 忽略数字后的其它字符
      checkQuartzRange(value, -1, 0, type)
    }
  }
}

/** 校验逗号分隔后的单个片段，与 Quartz storeExpressionVals 一致 */
function checkQuartzValue(text: string, type: number, noSpec: boolean[]) {
  const char = text[0]!
  if (char >= 'A' && char <= 'Z' && text !== 'L' && text !== 'LW' && !/^L-\d*W?$/.test(text)) {
    // 英文月份、星期：JAN-MAR、MON-FRI、FRI#3、FRIL
    const names = QUARTZ_FIELD_CONFIGS[type]?.names
    if (!names?.[text.slice(0, 3)] || (text[3] === '-' && !names[text.slice(4, 7)])) {
      throw new Error(`非法字符：${text}`)
    }
    if (type === QUARTZ_DAY_OF_WEEK && text[3] === '#') {
      checkQuartzNth(text.slice(4))
    }
    return
  }
  if (char === '?') {
    if (text.length > 2 || (type !== QUARTZ_DAY_OF_MONTH && type !== QUARTZ_DAY_OF_WEEK)) {
      throw new Error('? 仅用于日或周')
    }
    noSpec[type] = true
    return
  }
  if (char === '*' || char === '/') {
    if (text === '/') {
      throw new Error('/ 后须为数字')
    }
    const index = char === '*' ? 1 : 0
    if (text.length > 1 && text[index] === '/') {
      checkQuartzIncrement(parseQuartzInt(text.slice(index + 1)), type)
    }
    return
  }
  if (char === 'L') {
    if (type < QUARTZ_DAY_OF_MONTH) {
      throw new Error('L 不能用于秒、分、时')
    }
    if (
      type === QUARTZ_DAY_OF_MONTH
      && text.startsWith('L-')
      && (text === 'L-' || parseQuartzInt(`0${text.slice(2).replace('W', '')}`) > 30)
    ) {
      throw new Error('L- 偏移须为 0-30')
    }
    return
  }
  if (char >= '0' && char <= '9') {
    checkQuartzNumber(text, type)
    return
  }
  throw new Error(`非法字符：${char}`)
}

/**
 * 按 Quartz 2.5.2 CronExpression.isValidExpression 校验 CRON 表达式
 *
 * 用于提交给后端 Quartz 调度的表达式（如 IoT 定时触发）；CronUtils.validate 仍是 parse / 描述使用的宽松格式检查
 */
export function isValidQuartzCron(expression: string): boolean {
  const noSpec: boolean[] = []
  try {
    const fields = expression
      .toUpperCase()
      .split(/[\t ]+/)
      .filter(Boolean)
      .map(field => trimQuartzField(field))
    if (fields.length < 6 || fields.length > 7) {
      return false
    }
    for (let type = 0; type < fields.length; type++) {
      const field = fields[type]!
      if (
        type === QUARTZ_DAY_OF_WEEK
        && ((field.includes('L') && field.length > 1 && field.includes(','))
          || field.indexOf('#') !== field.lastIndexOf('#'))
      ) {
        return false
      }
      for (const text of field.split(',')) {
        if (text) {
          checkQuartzValue(text, type, noSpec)
        }
      }
    }
  } catch {
    return false
  }
  // 日、周有且只有一个为 ?
  return Boolean(noSpec[QUARTZ_DAY_OF_MONTH]) !== Boolean(noSpec[QUARTZ_DAY_OF_WEEK])
}

/** 校验单个触发器（与触发器 UI 必填项保持一致） */
export function validateTriggerItem(trigger: IotSceneRuleTrigger, index: number): string | null {
  if (!trigger.type) {
    return `触发器 ${index + 1}：触发方式不能为空`
  }
  // 设备类触发器都需要产品、设备
  if (isDeviceTrigger(trigger.type)) {
    if (!trigger.productId) {
      return `触发器 ${index + 1}：产品不能为空`
    }
    if (isEmptyDeviceId(trigger.deviceId)) {
      return `触发器 ${index + 1}：设备不能为空`
    }
    // 设备状态变更：只校验操作符 + 状态值
    if (trigger.type === IotRuleSceneTriggerTypeEnum.DEVICE_STATE_UPDATE) {
      if (!trigger.operator) {
        return `触发器 ${index + 1}：操作符不能为空`
      }
      if (isEmptyValue(trigger.value)) {
        return `触发器 ${index + 1}：设备状态不能为空`
      }
      return validateTriggerConditionGroups(trigger.conditionGroups, index)
    }
    if (!trigger.identifier) {
      return `触发器 ${index + 1}：监控项不能为空`
    }
    // 事件上报、服务调用只监听是否发生；属性上报需要比较条件
    const isEventOrService = trigger.type === IotRuleSceneTriggerTypeEnum.DEVICE_EVENT_POST || trigger.type === IotRuleSceneTriggerTypeEnum.DEVICE_SERVICE_INVOKE
    if (!isEventOrService) {
      if (!trigger.operator) {
        return `触发器 ${index + 1}：操作符不能为空`
      }
      if (isEmptyValue(trigger.value)) {
        return `触发器 ${index + 1}：比较值不能为空`
      }
      if (isRangeOperator(trigger.operator) && !isRangeValueComplete(trigger.value)) {
        return `触发器 ${index + 1}：请填写完整的比较范围`
      }
    }
    return validateTriggerConditionGroups(trigger.conditionGroups, index)
  }
  // 定时触发器需要 CRON 表达式
  if (trigger.type === IotRuleSceneTriggerTypeEnum.TIMER) {
    if (!trigger.cronExpression) {
      return `触发器 ${index + 1}：CRON 表达式不能为空`
    }
    if (!isValidQuartzCron(trigger.cronExpression)) {
      return `触发器 ${index + 1}：CRON 表达式格式不正确`
    }
  }
  return validateTriggerConditionGroups(trigger.conditionGroups, index)
}

/** 校验单个附加条件 */
export function validateTriggerCondition(condition: IotSceneRuleTriggerCondition, path: string): string | null {
  if (!condition.type) {
    return `${path}：条件类型不能为空`
  }
  if ([IotRuleSceneTriggerConditionTypeEnum.DEVICE_STATUS, IotRuleSceneTriggerConditionTypeEnum.DEVICE_PROPERTY].includes(condition.type as any)) {
    if (!condition.productId) {
      return `${path}：产品不能为空`
    }
    if (isEmptyDeviceId(condition.deviceId)) {
      return `${path}：设备不能为空`
    }
  }
  if (condition.type === IotRuleSceneTriggerConditionTypeEnum.DEVICE_STATUS) {
    if (!condition.operator) {
      return `${path}：操作符不能为空`
    }
    if (isEmptyValue(condition.param)) {
      return `${path}：设备状态不能为空`
    }
    return null
  }
  if (condition.type === IotRuleSceneTriggerConditionTypeEnum.DEVICE_PROPERTY) {
    if (!condition.identifier) {
      return `${path}：监控项不能为空`
    }
    if (!condition.operator) {
      return `${path}：操作符不能为空`
    }
    if (isEmptyValue(condition.param)) {
      return `${path}：比较值不能为空`
    }
    if (isRangeOperator(condition.operator) && !isRangeValueComplete(condition.param)) {
      return `${path}：请填写完整的比较范围`
    }
    return null
  }
  if (condition.type === IotRuleSceneTriggerConditionTypeEnum.CURRENT_TIME) {
    if (!condition.operator) {
      return `${path}：时间条件不能为空`
    }
    if (condition.operator === IotRuleSceneTriggerTimeOperatorEnum.TODAY.value) {
      return null
    }
    if (isEmptyValue(condition.param)) {
      return `${path}：时间值不能为空`
    }
    if (condition.operator === IotRuleSceneTriggerTimeOperatorEnum.BETWEEN_TIME.value) {
      const parts = String(condition.param).split(',')
      if (!parts[0]?.trim() || !parts[1]?.trim()) {
        return `${path}：开始和结束时间不能为空`
      }
    }
  }
  return null
}

/** 校验触发器附加条件组 */
export function validateTriggerConditionGroups(groups: IotSceneRuleTriggerCondition[][] | undefined, triggerIndex: number): string | null {
  if (!groups?.length) {
    return null
  }
  for (let groupIndex = 0; groupIndex < groups.length; groupIndex += 1) {
    const group = groups[groupIndex]
    if (!group?.length) {
      return `触发器 ${triggerIndex + 1} 子条件组 ${groupIndex + 1}：至少需要一个条件`
    }
    for (let conditionIndex = 0; conditionIndex < group.length; conditionIndex += 1) {
      const error = validateTriggerCondition(
        group[conditionIndex],
        `触发器 ${triggerIndex + 1} 子条件组 ${groupIndex + 1} 条件 ${conditionIndex + 1}`,
      )
      if (error) {
        return error
      }
    }
  }
  return null
}

/** 校验单个执行器（与执行器 UI 必填项保持一致） */
export function validateActionItem(action: IotSceneRuleAction, index: number): string | null {
  const prefix = `执行器 ${index + 1}`
  if (!action.type) {
    return `${prefix}：执行动作不能为空`
  }
  // 设备属性设置 / 服务调用：需要产品、设备和参数
  if (action.type === IotRuleSceneActionTypeEnum.DEVICE_PROPERTY_SET || action.type === IotRuleSceneActionTypeEnum.DEVICE_SERVICE_INVOKE) {
    if (!action.productId) {
      return `${prefix}：产品不能为空`
    }
    if (isEmptyDeviceId(action.deviceId)) {
      return `${prefix}：设备不能为空`
    }
    if (action.type === IotRuleSceneActionTypeEnum.DEVICE_SERVICE_INVOKE && !action.identifier) {
      return `${prefix}：服务不能为空`
    }
    if (isActionParamsEmpty(action.params)) {
      return `${prefix}：参数配置不能为空`
    }
    try {
      JSON.parse(String(action.params))
    } catch {
      return `${prefix}：参数格式须为合法 JSON`
    }
    return null
  }
  // 告警恢复：需要绑定告警配置
  if (action.type === IotRuleSceneActionTypeEnum.ALERT_RECOVER && !action.alertConfigId) {
    return `${prefix}：告警配置不能为空`
  }
  return null
}

/** 判断设备编号是否为空（0 表示全部设备，不算空） */
function isEmptyDeviceId(deviceId?: number) {
  return deviceId === undefined || deviceId === null
}
