import type { FormCreateOption } from '../../../../types/typing'
import { getConfig as getCoreConfig } from '../../../core/src'
import { deepMerge } from '../../../utils/src'

/** 获得表单配置，合并默认配置 */
export default function getConfig(option?: FormCreateOption): FormCreateOption {
  return deepMerge<FormCreateOption>(getCoreConfig(), option || {})
}
