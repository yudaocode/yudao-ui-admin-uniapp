import type { AiWriteGenerateReqVO, AiWriteSceneParams } from '@/api/ai1/write'

import { getDictLabel } from '@/hooks/useDict'
import { AiWriteOptionEnum, AiWriteTypeEnum, DICT_TYPE } from '@/utils/constants'

/** 写作示例：撰写 / 回复带预览正文，新场景只填表单 */
export interface AiWriteExample extends Partial<Omit<AiWriteGenerateReqVO, 'type'>> {
  data?: string // 预览区示例正文
}

export const WRITE_EXAMPLE: Record<AiWriteTypeEnum, AiWriteExample> = { // 写作点击示例时的数据：按写作场景
  [AiWriteTypeEnum.WRITING]: {
    prompt: 'vue',
    data: 'Vue.js 是一种用于构建用户界面的渐进式 JavaScript 框架。它的核心库只关注视图层，易于上手，同时也便于与其他库或已有项目整合。\n\nVue.js 的特点包括：\n- 响应式的数据绑定：Vue.js 会自动将数据与 DOM 同步，使得状态管理变得更加简单。\n- 组件化：Vue.js 允许开发者通过小型、独立和通常可复用的组件构建大型应用。\n- 虚拟 DOM：Vue.js 使用虚拟 DOM 实现快速渲染，提高了性能。\n\n总的来说，Vue.js 是一个灵活、高效的前端框架，适合从小型项目到大型企业级应用的开发。',
  },
  [AiWriteTypeEnum.REPLY]: {
    originalContent: '领导，我想请假',
    prompt: '不批',
    data: '您的请假申请已收悉，经核实和考虑，暂时无法批准您的请假申请。\n\n如有特殊情况或紧急事务，请及时与我联系。\n\n祝工作顺利。\n\n谢谢。',
  },
  [AiWriteTypeEnum.GENERAL]: {
    prompt: '为公司年会写一段 1 分钟的开场主持词，热闹、接地气',
  },
  [AiWriteTypeEnum.WEEKLY_REPORT]: {
    originalContent: '完成登录模块重构\n修复 3 个线上问题\n评审支付对接方案',
    prompt: '下周上线新版登录；风险：第三方短信通道不稳定',
    sceneParams: { period: '本周', role: '后端开发' },
  },
  [AiWriteTypeEnum.XIAOHONGSHU]: {
    prompt: '一款适合程序员的机械键盘',
    sceneParams: { audience: '每天敲代码的程序员', style: '测评', emoji: true, tagCount: 5 },
  },
  [AiWriteTypeEnum.REWRITE]: {
    originalContent: '我们这个产品真的很好用，大家用了都说好，功能很多很强大。',
    sceneParams: { mode: '润色' },
  },
  [AiWriteTypeEnum.TRANSLATE]: {
    originalContent: '芋道是一个开源的快速开发平台。\n\n- 支持多租户\n- 支持工作流',
    sceneParams: {
      sourceLanguage: AiWriteOptionEnum.AUTO,
      targetLanguage: 3,
      domain: '技术',
      preserveFormat: true,
    },
  },
}

/** 场景参数的展示，如“自动 → 英文 · 技术”；旧记录为空，后端未设置的键返回 null */
export function formatWriteSceneParams(params?: AiWriteSceneParams | null) {
  if (!params) {
    return ''
  }
  const language = (value?: number) => getDictLabel(DICT_TYPE.AI_WRITE_LANGUAGE, value)
  return [
    params.targetLanguage
      ? `${language(params.sourceLanguage)} → ${language(params.targetLanguage)}`
      : '',
    params.domain,
    params.preserveFormat != null ? (params.preserveFormat ? '保留格式' : '不保留格式') : '',
    params.mode,
    params.style,
    params.audience,
    params.emoji != null ? (params.emoji ? '使用 emoji' : '不用 emoji') : '',
    params.tagCount != null ? `${params.tagCount} 个标签` : '',
    params.period,
    params.role,
  ].filter(Boolean).join(' · ')
}
