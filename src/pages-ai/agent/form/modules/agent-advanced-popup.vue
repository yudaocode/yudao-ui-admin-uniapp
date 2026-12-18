<script lang="ts" setup>
import type { FormInstance } from '@wot-ui/ui/components/wd-form/types'
import type { SelectPickerInstance } from '@wot-ui/ui/components/wd-select-picker/types'
import type { AiAgentCompactionConfig, AiAgentSaveReqVO } from '@/api/ai/agent'
import type { AiHookRespVO } from '@/api/ai/hook'
import type { AiSensitiveWordConfigRespVO } from '@/api/ai/safety'
import type { AiToolRespVO } from '@/api/ai/tool'

import { computed, ref } from 'vue'

import { getSimpleHookList } from '@/api/ai/hook'
import { getSimpleSensitiveWordConfigList } from '@/api/ai/safety'
import { getSimpleToolList } from '@/api/ai/tool'
import { getIntDictOptions } from '@/hooks/useDict'
import { AiToolChoiceStrategyEnum, DICT_TYPE } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/number'
import { createFormSchema } from '@/utils/wot'

/** 高级设置的字段：打开时从编排台复制，确定时写回 */
type AgentAdvanced = Pick<
  AiAgentSaveReqVO,
  | 'maxIterations'
  | 'showToolProcess'
  | 'toolChoiceStrategy'
  | 'toolChoiceName'
  | 'taskEnabled'
  | 'askQuestionEnabled'
  | 'compactionEnabled'
  | 'compactionConfig'
  | 'hookIds'
  | 'sensitiveFilterEnabled'
  | 'sensitiveWordConfigId'
>

const emit = defineEmits<{
  confirm: [data: AgentAdvanced]
}>()

const COMPACTION_FIELDS: {
  key: keyof AiAgentCompactionConfig
  label: string
  max: number
  step: number
}[] = [
  { key: 'triggerTokens', label: '触发 Token 数', max: 2000000, step: 1000 },
  { key: 'triggerMessages', label: '触发消息数', max: 10000, step: 10 },
  { key: 'keepTokens', label: '保留 Token 数', max: 2000000, step: 1000 },
  { key: 'keepMessages', label: '保留消息数', max: 10000, step: 10 },
] // 上下文压缩参数的输入项

const visible = ref(false)
const formData = ref<AgentAdvanced>({})
const compactionConfig = ref<AiAgentCompactionConfig>({}) // 上下文压缩参数：单独编辑，确定时整理后写回
const formSchema = createFormSchema({
  maxIterations: [{ required: true, message: '最大迭代轮数不能为空' }],
  toolChoiceName: [{ required: () => formData.value.toolChoiceStrategy === AiToolChoiceStrategyEnum.SPECIFIC, message: '请选择一个工具' }],
  sensitiveWordConfigId: [{ required: () => !!formData.value.sensitiveFilterEnabled, message: '已开启敏感词过滤，请选择敏感词配置' }],
})
const formRef = ref<FormInstance>()

const toolList = ref<AiToolRespVO[]>([]) // 当前用户可用的工具
const selectedToolIds = ref<number[]>([]) // 编排台已选用的工具编号；没有开启工具时为空
const toolOptions = computed(() => toolList.value.filter(item => selectedToolIds.value.includes(item.id!))) // 可指定的工具：只能从已选用的工具里选
const hookList = ref<AiHookRespVO[]>([]) // 已开启的 Hook
const hookLoaded = ref(false) // 是否已加载 Hook：加载前不判断已选的 Hook 是否可用
const sensitiveList = ref<AiSensitiveWordConfigRespVO[]>([]) // 已开启的敏感词配置
const hookPickerRef = ref<SelectPickerInstance>()
const hookPickerValue = ref<number[]>([])

/** 获取 Hook 名称：已停用或已删除的 Hook 保留选择，运行时跳过 */
function getHookName(id: number) {
  const hook = hookList.value.find(item => item.id === id)
  if (hook) {
    return hook.name
  }
  return hookLoaded.value ? `Hook #${id}（已停用或已删除）` : `Hook #${id}`
}

/** 获取 Hook 类型 */
function getHookType(id: number) {
  return hookList.value.find(item => item.id === id)?.type
}

/** 打开 Hook 选择 */
function openHookPicker() {
  hookPickerValue.value = [...(formData.value.hookIds ?? [])]
  hookPickerRef.value?.open()
}

/** 确认 Hook 选择：保留已选的顺序，新增的追加在末尾 */
function handleHookConfirm({ value }: { value: number[] }) {
  const ids = Array.isArray(value) ? value : []
  const kept = (formData.value.hookIds ?? []).filter(id => ids.includes(id) || !hookList.value.some(item => item.id === id))
  formData.value.hookIds = [...kept, ...ids.filter(id => !kept.includes(id))]
}

/** 调整 Hook 执行顺序 */
function moveHook(index: number, offset: number) {
  const ids = formData.value.hookIds ?? []
  const target = index + offset
  if (target < 0 || target >= ids.length) {
    return
  }
  const [id] = ids.splice(index, 1)
  ids.splice(target, 0, id)
}

/** 移除 Hook */
function removeHook(index: number) {
  formData.value.hookIds?.splice(index, 1)
}

/** 打开弹层：复制编排台当前的高级设置 */
async function open(agent: Partial<AiAgentSaveReqVO>) {
  formData.value = {
    maxIterations: agent.maxIterations,
    showToolProcess: agent.showToolProcess,
    toolChoiceStrategy: agent.toolChoiceStrategy,
    toolChoiceName: agent.toolChoiceName,
    taskEnabled: agent.taskEnabled,
    askQuestionEnabled: agent.askQuestionEnabled,
    compactionEnabled: agent.compactionEnabled,
    hookIds: [...(agent.hookIds ?? [])],
    sensitiveFilterEnabled: agent.sensitiveFilterEnabled,
    sensitiveWordConfigId: agent.sensitiveWordConfigId,
  }
  compactionConfig.value = { ...agent.compactionConfig }
  selectedToolIds.value = agent.toolEnabled ? [...(agent.toolIds ?? [])] : []
  visible.value = true
  formRef.value?.reset()
  // 选项只加载一次，互不影响
  const loaders: Promise<unknown>[] = []
  if (toolList.value.length === 0) {
    loaders.push(getSimpleToolList().then((list) => {
      toolList.value = list
    }))
  }
  if (!hookLoaded.value) {
    loaders.push(getSimpleHookList().then((list) => {
      hookList.value = list
      hookLoaded.value = true
    }))
  }
  if (sensitiveList.value.length === 0) {
    loaders.push(getSimpleSensitiveWordConfigList().then((list) => {
      sensitiveList.value = list
    }))
  }
  await Promise.allSettled(loaders)
}

/** 确定：校验后把高级设置交回编排台 */
async function handleSubmit() {
  const { valid } = await formRef.value!.validate()
  if (!valid) {
    return
  }
  // 策略不是指定工具时不带工具名；压缩参数只保留填写的项，都没有填时为空
  const data: AgentAdvanced = { ...formData.value }
  if (data.toolChoiceStrategy !== AiToolChoiceStrategyEnum.SPECIFIC) {
    data.toolChoiceName = undefined
  }
  const config: AiAgentCompactionConfig = {}
  COMPACTION_FIELDS.forEach(({ key }) => {
    const value = compactionConfig.value[key]
    if (value !== undefined && value !== null) {
      config[key] = value
    }
  })
  data.compactionConfig = Object.keys(config).length > 0 ? config : undefined
  data.sensitiveWordConfigId = data.sensitiveWordConfigId || undefined // 清空时按未选择提交
  visible.value = false
  emit('confirm', data)
}

/** 编排台打开高级设置 */
defineExpose({ open })
</script>

<template>
  <!-- 高级设置：运行控制、内置能力、Hook、敏感词；点击「确定」才写回编排台，保存 Agent 时一并提交 -->
  <wd-popup
    v-model="visible"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="border-radius: 32rpx 32rpx 0 0;"
  >
    <view class="flex flex-col" style="max-height: 85vh;">
      <view class="flex shrink-0 items-center justify-between px-24rpx pb-16rpx pt-24rpx">
        <text class="text-32rpx text-[#222] font-semibold">高级设置</text>
        <wd-icon name="close" size="36rpx" color="#999" @click="visible = false" />
      </view>
      <scroll-view scroll-y class="min-h-0 flex-1">
        <wd-form ref="formRef" :model="formData" :schema="formSchema">
          <!-- 运行控制 -->
          <view class="px-24rpx pb-12rpx pt-12rpx text-28rpx text-[#333] font-semibold">
            运行控制
          </view>
          <wd-cell-group border>
            <wd-form-item title="最大迭代轮数" title-width="220rpx" prop="maxIterations">
              <wd-input-number :model-value="formData.maxIterations ?? ''" allow-null :min="1" :max="100" :precision="0" @update:model-value="value => formData.maxIterations = toFiniteNumber(value)" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                一条回复里工具循环的轮数上限；超出后工具不再执行，由模型基于已有结果收尾
              </view>
            </wd-form-item>
            <wd-form-item title="展示工具调用" title-width="220rpx" prop="showToolProcess">
              <wd-switch v-model="formData.showToolProcess" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                关闭后，对话里只展示工具的名称与状态，不展示入参与结果
              </view>
            </wd-form-item>
            <wd-form-item title="工具选择策略" title-width="220rpx" prop="toolChoiceStrategy">
              <wd-radio-group v-model="formData.toolChoiceStrategy" type="button">
                <wd-radio
                  v-for="dict in getIntDictOptions(DICT_TYPE.AI_TOOL_CHOICE_STRATEGY)"
                  :key="dict.value"
                  :value="dict.value"
                >
                  {{ dict.label }}
                </wd-radio>
              </wd-radio-group>
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                「必须使用」「指定工具」在达到最大迭代轮数后改为不使用，由模型收尾；个别模型不支持时由模型供应商返回错误
              </view>
            </wd-form-item>
            <template v-if="formData.toolChoiceStrategy === AiToolChoiceStrategyEnum.SPECIFIC">
              <yd-form-picker
                v-model="formData.toolChoiceName"
                label="指定工具"
                label-width="220rpx"
                prop="toolChoiceName"
                :columns="toolOptions"
                label-key="name"
                value-key="code"
                filterable
                placeholder="请选择工具"
              />
              <view v-if="toolOptions.length === 0" class="bg-white px-32rpx pb-16rpx text-22rpx text-[#999]">
                请先在「能力配置」里开启并选择工具
              </view>
            </template>
          </wd-cell-group>

          <!-- 内置能力 -->
          <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
            内置能力
          </view>
          <wd-cell-group border>
            <wd-form-item title="任务" title-width="220rpx" prop="taskEnabled">
              <wd-switch v-model="formData.taskEnabled" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                复杂任务先拆成任务清单（todo_write），再逐项推进并同步进度
              </view>
            </wd-form-item>
            <wd-form-item title="向用户提问" title-width="220rpx" prop="askQuestionEnabled">
              <wd-switch v-model="formData.askQuestionEnabled" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                信息不足时暂停并向用户提问（ask_question），用户回答后接着生成
              </view>
            </wd-form-item>
            <wd-form-item title="上下文压缩" title-width="220rpx" prop="compactionEnabled">
              <wd-switch v-model="formData.compactionEnabled" />
              <view class="mt-8rpx text-22rpx text-[#999] leading-32rpx">
                对话过长时把较早的消息整理成摘要，保留最近的原文；关闭后不再生成新的摘要
              </view>
            </wd-form-item>
            <template v-if="formData.compactionEnabled">
              <wd-form-item v-for="item in COMPACTION_FIELDS" :key="item.key" :title="item.label" title-width="220rpx">
                <wd-input-number
                  :model-value="compactionConfig[item.key] ?? ''"
                  allow-null
                  :min="0"
                  :max="item.max"
                  :step="item.step"
                  :precision="0"
                  input-width="200rpx"
                  placeholder="沿用全局"
                  @update:model-value="value => compactionConfig[item.key] = toFiniteNumber(value)"
                />
              </wd-form-item>
              <view class="bg-white px-32rpx pb-16rpx text-22rpx text-[#999] leading-32rpx">
                留空沿用全局配置；0 表示自动：Token 数按模型的上下文窗口计算，消息数不限制。
              </view>
            </template>
          </wd-cell-group>

          <!-- Hook -->
          <view class="flex items-center justify-between px-24rpx pb-12rpx pt-24rpx">
            <text class="text-28rpx text-[#333] font-semibold">Hook</text>
            <wd-button size="small" variant="plain" @click="openHookPicker">
              选择 Hook
            </wd-button>
          </view>
          <view class="mx-24rpx rounded-12rpx bg-white p-20rpx">
            <view class="mb-12rpx text-22rpx text-[#999] leading-32rpx">
              在每条回复的模型执行前后、每次工具执行前后依次调用，列表顺序就是执行顺序
            </view>
            <view v-if="!formData.hookIds?.length" class="py-16rpx text-center text-24rpx text-[#999]">
              无（不使用 Hook）
            </view>
            <view
              v-for="(id, index) in formData.hookIds"
              :key="id"
              class="mb-12rpx flex items-center gap-12rpx rounded-8rpx bg-[#f7f8fa] px-16rpx py-16rpx"
            >
              <text class="shrink-0 text-24rpx text-[#999]">{{ index + 1 }}.</text>
              <text class="min-w-0 flex-1 truncate text-26rpx text-[#333]">{{ getHookName(id) }}</text>
              <dict-tag :type="DICT_TYPE.AI_SCRIPT_TYPE" :value="getHookType(id)" />
              <wd-icon name="arrow-up" size="32rpx" :color="index === 0 ? '#ccc' : '#666'" @click="moveHook(index, -1)" />
              <wd-icon name="arrow-down" size="32rpx" :color="index === formData.hookIds!.length - 1 ? '#ccc' : '#666'" @click="moveHook(index, 1)" />
              <wd-icon name="delete" size="32rpx" color="#f56c6c" @click="removeHook(index)" />
            </view>
          </view>

          <!-- 敏感词 -->
          <view class="px-24rpx pb-12rpx pt-24rpx text-28rpx text-[#333] font-semibold">
            敏感词
          </view>
          <wd-cell-group border>
            <wd-form-item title="敏感词过滤" title-width="220rpx" prop="sensitiveFilterEnabled" center>
              <wd-switch v-model="formData.sensitiveFilterEnabled" />
            </wd-form-item>
            <yd-form-picker
              v-model="formData.sensitiveWordConfigId"
              label="敏感词配置"
              label-width="220rpx"
              prop="sensitiveWordConfigId"
              :columns="sensitiveList"
              label-key="name"
              value-key="id"
              clearable
              :disabled="!formData.sensitiveFilterEnabled"
              placeholder="请选择敏感词配置"
            />
          </wd-cell-group>
        </wd-form>
        <view class="h-24rpx" />
      </scroll-view>
      <view class="flex shrink-0 gap-24rpx px-24rpx pb-24rpx pt-16rpx">
        <wd-button class="flex-1" variant="plain" @click="visible = false">
          取消
        </wd-button>
        <wd-button class="flex-1" type="primary" @click="handleSubmit">
          确定
        </wd-button>
      </view>
    </view>

    <!-- Hook 选择 -->
    <wd-select-picker
      ref="hookPickerRef"
      :model-value="hookPickerValue"
      title="选择 Hook"
      type="checkbox"
      filterable
      :columns="hookList"
      label-key="name"
      value-key="id"
      root-portal
      @confirm="handleHookConfirm"
    />
  </wd-popup>
</template>
