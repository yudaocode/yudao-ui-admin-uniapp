<script lang="ts" setup>
import type { AiSessionMessageAnswerReqVO, SessionMessageAsk } from '@/api/ai1/session/message'

import { computed, ref } from 'vue'

const props = defineProps<{
  ask: SessionMessageAsk // 提问
  answerable?: boolean // 是否可以回答：所在回复已成功结束、是最新一条，且没有在接收
  expired?: boolean // 是否已失效：所在回复已停止、失败，或之后已有新消息
  submitting?: boolean // 是否正在提交
}>()

const emit = defineEmits<{
  submit: [answers: AiSessionMessageAnswerReqVO['answers']] // 提交回答：每题为回答或明确跳过
}>()

const ANSWER_MAX_LENGTH = 1000 // 自定义回答的长度上限

const drafts = ref<{ options: string[], text: string, skipped: boolean }[]>(
  (props.ask.questions || []).map(() => ({ options: [], text: '', skipped: false })),
) // 每题的草稿：选中的选项 + 自定义回答 + 是否明确跳过
const current = ref(0) // 当前显示的题目下标
const total = computed(() => props.ask.questions?.length || 0)
const isLast = computed(() => current.value >= total.value - 1)
const answered = computed(() => !!props.ask.answers?.length || !!props.ask.continuationMessageId) // 是否已提交：回答非空，或已有续接消息（回答内容尚未同步）
const answeredCount = computed(() => props.ask.questions?.filter((_, index) => !!getAnswerText(index)).length || 0) // 已回答的题数：跳过的题不计
const paged = computed(() => !answered.value && !props.expired) // 是否逐题显示：待回答且没有失效
const editable = computed(() => !answered.value && !!props.answerable && !props.submitting)

/** 单题是否已作答：选了选项或填了自定义回答 */
function isCompleted(index: number) {
  const draft = drafts.value[index]
  return !!draft && (draft.options.length > 0 || !!draft.text.trim())
}

/** 单题是否已处理：已作答或明确跳过 */
function isHandled(index: number) {
  return isCompleted(index) || !!drafts.value[index]?.skipped
}

/** 是否选中 */
function isSelected(index: number, label: string) {
  return !!drafts.value[index]?.options.includes(label)
}

/** 选择选项：单选时替换，再次点击取消；多选时切换 */
function toggleOption(index: number, label: string, multiSelect: boolean) {
  const draft = drafts.value[index]
  if (!editable.value || !draft) {
    return
  }
  draft.skipped = false
  if (draft.options.includes(label)) {
    draft.options = draft.options.filter(item => item !== label)
  } else {
    draft.options = multiSelect ? [...draft.options, label] : [label]
  }
}

/** 填写自定义回答：填写即取消跳过 */
function handleTextChange(index: number, value: unknown) {
  const draft = drafts.value[index]
  if (!draft) {
    return
  }
  draft.text = String(value ?? '')
  draft.skipped = false
}

/** 已提交的单题回答文本：跳过、没有回答时为空串 */
function getAnswerText(index: number) {
  const answer = props.ask.answers?.[index]
  return answer?.skipped
    ? ''
    : [...(answer?.options || []), ...(answer?.text ? [answer.text] : [])].join('、')
}

/** 提交回答：仍有未处理的题目时，翻到第一道 */
function handleSubmit() {
  if (!editable.value) {
    return
  }
  const unhandled = drafts.value.findIndex((_, index) => !isHandled(index))
  if (unhandled >= 0) {
    current.value = unhandled
    return
  }
  emit('submit', drafts.value.map(draft => draft.skipped
    ? { skipped: true }
    : {
        options: draft.options.length > 0 ? [...draft.options] : undefined,
        text: draft.text.trim() || undefined,
      }))
}

/** 翻题：超出范围时不动 */
function handlePage(step: number) {
  const index = current.value + step
  if (index >= 0 && index < total.value) {
    current.value = index
  }
}

/** 跳过当前题：只标记、清空本题草稿，不提交；不是最后一题时翻到下一题 */
function handleSkip() {
  if (!editable.value) {
    return
  }
  drafts.value[current.value] = { options: [], text: '', skipped: true }
  if (!isLast.value) {
    current.value++
  }
}
</script>

<template>
  <!-- 向用户提问：待回答时逐题选择、填写或跳过后一次提交；已回答、已失效时只读概览 -->
  <view class="my-8rpx border border-[#e8e8e8] rounded-16rpx border-solid bg-[#fafafa] px-24rpx py-20rpx">
    <!-- 已回答：统计 -->
    <view v-if="ask.answers?.length" class="mb-12rpx text-22rpx text-[#999]">
      提问 · {{ answeredCount }}/{{ total }} 已回答
    </view>
    <!-- 题目：待回答时一次只显示一题（草稿都保留），其它状态显示全部 -->
    <view
      v-for="(question, index) in ask.questions"
      v-show="!paged || index === current"
      :key="index"
      :class="!paged && index > 0 ? 'mt-24rpx' : ''"
    >
      <view class="mb-12rpx flex flex-wrap items-center gap-10rpx text-27rpx text-[#333] leading-42rpx">
        <wd-tag v-if="question.header" variant="light">
          {{ question.header }}
        </wd-tag>
        <text>{{ question.question }}</text>
        <text v-if="question.multiSelect" class="text-22rpx text-[#999]">（可多选）</text>
        <wd-tag v-if="paged && drafts[index]?.skipped" variant="light">
          已跳过
        </wd-tag>
      </view>
      <!-- 已回答：按题序展示回答，跳过的题为未回答 -->
      <view v-if="answered" class="flex items-start gap-8rpx text-25rpx leading-40rpx">
        <template v-if="getAnswerText(index)">
          <wd-icon name="check" size="26rpx" color="#52c41a" custom-class="mt-6rpx" />
          <text class="min-w-0 flex-1 break-all text-[#666]">{{ getAnswerText(index) }}</text>
        </template>
        <text v-else class="text-[#999]">{{ ask.answers?.length ? '未回答' : '回答已提交，详情待同步' }}</text>
      </view>
      <!-- 待回答、已失效：选项 + 自定义回答 -->
      <template v-else>
        <view class="flex flex-col gap-12rpx">
          <view
            v-for="option in question.options"
            :key="option.label"
            class="ask-option"
            :class="{ 'ask-option-selected': isSelected(index, option.label), 'ask-option-disabled': !editable }"
            @click="toggleOption(index, option.label, !!question.multiSelect)"
          >
            <text class="text-26rpx text-[#333]">{{ option.label }}</text>
            <text v-if="option.description" class="mt-4rpx text-22rpx text-[#999] leading-34rpx">{{ option.description }}</text>
          </view>
        </view>
        <view class="mt-12rpx rounded-12rpx bg-white">
          <wd-input
            :model-value="drafts[index]?.text"
            :maxlength="ANSWER_MAX_LENGTH"
            placeholder="其他：输入你的回答"
            :disabled="!editable"
            clearable
            @update:model-value="value => handleTextChange(index, value)"
          />
        </view>
      </template>
    </view>
    <!-- 已失效 -->
    <view v-if="!answered && expired" class="mt-16rpx text-right text-22rpx text-[#999]">
      该提问已失效
    </view>
    <!-- 待回答：左侧翻题，右侧跳过、下一题、提交回答 -->
    <view v-else-if="paged" class="mt-20rpx flex items-center gap-12rpx">
      <view v-if="total > 1" class="flex items-center gap-12rpx">
        <wd-icon name="arrow-left" size="32rpx" :color="current === 0 ? '#ccc' : '#666'" @click="handlePage(-1)" />
        <text class="text-22rpx text-[#999]">{{ current + 1 }}/{{ total }}</text>
        <wd-icon name="arrow-right" size="32rpx" :color="isLast ? '#ccc' : '#666'" @click="handlePage(1)" />
      </view>
      <view class="ml-auto flex items-center gap-16rpx">
        <wd-button size="small" variant="plain" :disabled="!editable" @click="handleSkip">
          跳过
        </wd-button>
        <wd-button v-if="!isLast" size="small" type="primary" :disabled="!editable || !isHandled(current)" @click="handlePage(1)">
          下一题
        </wd-button>
        <wd-button v-else size="small" type="primary" :loading="submitting" :disabled="!editable || !isHandled(current)" @click="handleSubmit">
          提交回答
        </wd-button>
      </view>
    </view>
  </view>
</template>

<style lang="scss" scoped>
.ask-option {
  display: flex;
  flex-direction: column;
  padding: 16rpx 20rpx;
  background: #fff;
  border: 2rpx solid #e8e8e8;
  border-radius: 12rpx;
}

.ask-option-selected {
  background: #e6f4ff;
  border-color: #1677ff;
}

.ask-option-disabled {
  opacity: 0.7;
}
</style>
