<template>
  <!-- 写作参数：按场景显示字段 -->
  <view class="overflow-hidden rounded-16rpx bg-white shadow-sm">
    <view class="flex items-center justify-between px-24rpx pt-24rpx">
      <text class="text-30rpx text-[#222] font-semibold">写作参数</text>
      <view class="flex items-center gap-6rpx text-24rpx text-[#1677ff]" @click="handleExample">
        <wd-icon name="question-circle" size="28rpx" color="#1677ff" />
        <text>示例</text>
      </view>
    </view>

    <!-- 场景 -->
    <view class="px-24rpx pt-20rpx">
      <view class="mb-12rpx text-26rpx text-[#666]">
        场景
      </view>
      <WriteTag :model-value="formData.type" :tags="sceneOptions" @update:model-value="switchScene" />
    </view>

    <wd-form ref="formRef" :model="formData">
      <wd-cell-group border>
        <ModelFormPicker
          v-model="modelId"
          :options="models"
          label="模型"
          label-width="160rpx"
          placeholder="请选择对话模型"
          :disabled="writing"
        />
      </wd-cell-group>
    </wd-form>

    <view class="px-24rpx pb-24rpx">
      <!-- 原文类输入：回复、周报、润色 / 改写、文本翻译 -->
      <view v-if="originalLabel" class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          <text class="mr-4rpx text-[#f5222d]">*</text>{{ originalLabel }}
        </view>
        <wd-textarea
          v-model="formData.originalContent"
          :placeholder="`请输入${originalLabel}`"
          :maxlength="-1"
          custom-class="rounded-12rpx bg-[#f7f8fa]"
        />
        <view class="mt-6rpx text-right text-22rpx text-[#999]">
          {{ formData.originalContent.length }} 字
        </view>
      </view>
      <!-- 主题 / 要求 / 补充说明 -->
      <view class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          <text v-if="promptRequired" class="mr-4rpx text-[#f5222d]">*</text>{{ promptLabel }}
        </view>
        <wd-textarea
          v-model="formData.prompt"
          :placeholder="promptRequired ? `请输入${promptLabel}` : '选填'"
          :maxlength="-1"
          custom-class="rounded-12rpx bg-[#f7f8fa]"
        />
      </view>

      <!-- 周报 -->
      <template v-if="formData.type === AiWriteTypeEnum.WEEKLY_REPORT">
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            周期
          </view>
          <wd-input v-model="formData.sceneParams!.period" :maxlength="50" placeholder="选填，如：本周" clearable />
        </view>
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            岗位 / 团队
          </view>
          <wd-input v-model="formData.sceneParams!.role" :maxlength="50" placeholder="选填" clearable />
        </view>
      </template>
      <!-- 小红书 -->
      <template v-if="formData.type === AiWriteTypeEnum.XIAOHONGSHU">
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-4rpx text-[#f5222d]">*</text>目标受众
          </view>
          <wd-input v-model="formData.sceneParams!.audience" :maxlength="100" placeholder="如：刚入职的程序员" clearable />
        </view>
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-4rpx text-[#f5222d]">*</text>风格
          </view>
          <WriteTag v-model="formData.sceneParams!.style" :tags="toOptions(AI_WRITE_XHS_STYLES)" />
        </view>
        <view class="mt-20rpx flex items-center justify-between">
          <text class="text-26rpx text-[#666]">使用 emoji</text>
          <wd-switch v-model="formData.sceneParams!.emoji" />
        </view>
        <view class="mt-20rpx flex items-center justify-between">
          <text class="text-26rpx text-[#666]">话题标签数</text>
          <wd-input-number v-model="formData.sceneParams!.tagCount" :min="0" :max="10" />
        </view>
      </template>
      <!-- 润色 / 改写 -->
      <view v-if="formData.type === AiWriteTypeEnum.REWRITE" class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          <text class="mr-4rpx text-[#f5222d]">*</text>方式
        </view>
        <WriteTag v-model="formData.sceneParams!.mode" :tags="toOptions(AI_WRITE_REWRITE_MODES)" />
      </view>
      <!-- 文本翻译：目标语言必选且不同于源语言；不使用“输出语言” -->
      <template v-if="formData.type === AiWriteTypeEnum.TRANSLATE">
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            源语言
          </view>
          <WriteTag v-model="formData.sceneParams!.sourceLanguage" :tags="languageOptions" />
        </view>
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-4rpx text-[#f5222d]">*</text>目标语言
          </view>
          <WriteTag v-model="formData.sceneParams!.targetLanguage" :tags="targetLanguageOptions" />
        </view>
        <view class="mt-20rpx">
          <view class="mb-12rpx text-26rpx text-[#666]">
            <text class="mr-4rpx text-[#f5222d]">*</text>领域
          </view>
          <WriteTag v-model="formData.sceneParams!.domain" :tags="toOptions(AI_WRITE_TRANSLATE_DOMAINS)" />
        </view>
        <view class="mt-20rpx flex items-center justify-between gap-16rpx">
          <text class="text-26rpx text-[#666]">保留格式（换行、列表、Markdown、代码、链接）</text>
          <wd-switch v-model="formData.sceneParams!.preserveFormat" />
        </view>
      </template>

      <!-- 字典项：按场景显示 -->
      <view v-if="show.format" class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          格式
        </view>
        <WriteTag v-model="formData.format" :tags="getIntDictOptions(DICT_TYPE.AI_WRITE_FORMAT)" />
      </view>
      <view v-if="show.tone" class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          语气
        </view>
        <WriteTag v-model="formData.tone" :tags="getIntDictOptions(DICT_TYPE.AI_WRITE_TONE)" />
      </view>
      <view v-if="show.language" class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          输出语言
        </view>
        <WriteTag v-model="formData.language" :tags="languageOptions" />
      </view>
      <view v-if="show.length" class="mt-20rpx">
        <view class="mb-12rpx text-26rpx text-[#666]">
          长度
        </view>
        <WriteTag v-model="formData.length" :tags="getIntDictOptions(DICT_TYPE.AI_WRITE_LENGTH)" />
      </view>
    </view>
  </view>
</template>

<script lang="ts" setup>
import type { AiWriteGenerateReqVO } from '@/api/ai1/write'
import type { AiModelRespVO } from '@/api/ai1/model/model'
import { computed, onMounted, ref } from 'vue'
import { getSimpleModelList } from '@/api/ai1/model/model'
import { getIntDictOptions } from '@/hooks/useDict'
import ModelFormPicker from '@/pages-ai1/model/model/components/model-form-picker.vue'
import {
  AI_WRITE_ORIGINAL_LABELS,
  AI_WRITE_PROMPT_LABELS,
  AI_WRITE_REWRITE_MODES,
  AI_WRITE_TRANSLATE_DOMAINS,
  AI_WRITE_XHS_STYLES,
  AiModelTypeEnum,
  AiWriteOptionEnum,
  AiWriteTypeEnum,
  DICT_TYPE,
} from '@/utils/constants'
import { WRITE_EXAMPLE } from '../constants'
import WriteTag from './write-tag.vue'

defineProps<{
  writing: boolean // 是否生成中
}>()

const emit = defineEmits<{
  example: [type: AiWriteTypeEnum] // 点击示例
  reset: [] // 重置当前场景
}>()

/** 场景表单：模型各场景共用，提交时再合并；原文、要求在表单内始终是字符串，便于校验和统计字数 */
type WriteFormData = Omit<AiWriteGenerateReqVO, 'modelId' | 'originalContent' | 'prompt'> & {
  originalContent: string
  prompt: string
}

const models = ref<AiModelRespVO[]>([]) // 可用的对话模型
const modelId = ref<number>() // 模型：各场景共用
const formData = ref<WriteFormData>(initData(AiWriteTypeEnum.WRITING)) // 当前场景的表单
const recordFormData = {} as Record<AiWriteTypeEnum, WriteFormData> // 切换场景时保留各场景已填的内容

const sceneOptions = computed(() => // 场景选项：字典中前端已支持（有示例）的场景
  getIntDictOptions(DICT_TYPE.AI_WRITE_TYPE).filter(item => item.value in WRITE_EXAMPLE))
const languageOptions = computed(() => getIntDictOptions(DICT_TYPE.AI_WRITE_LANGUAGE)) // 含“自动”
const targetLanguageOptions = computed(() => languageOptions.value.filter(item => item.value !== AiWriteOptionEnum.AUTO)) // 目标语言不含“自动”
const originalLabel = computed(() => AI_WRITE_ORIGINAL_LABELS[formData.value.type] || '') // 原文标题，为空不显示
const promptLabel = computed(() => AI_WRITE_PROMPT_LABELS[formData.value.type]) // 要求标题
const promptRequired = computed(() => [ // 要求是否必填
  AiWriteTypeEnum.WRITING,
  AiWriteTypeEnum.REPLY,
  AiWriteTypeEnum.GENERAL,
  AiWriteTypeEnum.XIAOHONGSHU,
].includes(formData.value.type))
const show = computed(() => { // 按场景显示的字典字段；润色保持原文语言、翻译使用目标语言，都不显示“输出语言”和长度
  const type = formData.value.type
  const article = [AiWriteTypeEnum.WRITING, AiWriteTypeEnum.REPLY, AiWriteTypeEnum.GENERAL]
  const withLanguage = [...article, AiWriteTypeEnum.WEEKLY_REPORT, AiWriteTypeEnum.XIAOHONGSHU]
  return {
    format: article.includes(type),
    tone: type !== AiWriteTypeEnum.XIAOHONGSHU,
    language: withLanguage.includes(type),
    length: withLanguage.includes(type),
  }
})

/** 字符串数组转选项 */
function toOptions(values: string[]) {
  return values.map(value => ({ label: value, value }))
}

/** 场景的初始表单：字典选项默认“自动”，周报语气默认“专业” */
function initData(type: AiWriteTypeEnum): WriteFormData {
  const data: WriteFormData = {
    type,
    prompt: '',
    originalContent: '',
    length: AiWriteOptionEnum.AUTO,
    format: AiWriteOptionEnum.AUTO,
    tone: type === AiWriteTypeEnum.WEEKLY_REPORT ? AiWriteOptionEnum.TONE_PROFESSIONAL : AiWriteOptionEnum.AUTO,
    language: AiWriteOptionEnum.AUTO,
    sceneParams: {},
  }
  if (type === AiWriteTypeEnum.XIAOHONGSHU) {
    data.sceneParams = { audience: '', style: AI_WRITE_XHS_STYLES[0], emoji: true, tagCount: 5 }
  } else if (type === AiWriteTypeEnum.REWRITE) {
    data.sceneParams = { mode: AI_WRITE_REWRITE_MODES[0] }
  } else if (type === AiWriteTypeEnum.TRANSLATE) {
    data.sceneParams = {
      sourceLanguage: AiWriteOptionEnum.AUTO,
      targetLanguage: undefined,
      domain: AI_WRITE_TRANSLATE_DOMAINS[0],
      preserveFormat: true,
    }
  }
  return data
}

/** 加载对话模型：未选择时选中第一个（列表与系统默认模型同排序，首个即系统默认） */
async function getModelList() {
  models.value = await getSimpleModelList(AiModelTypeEnum.CHAT)
  modelId.value ??= models.value[0]?.id
}

/** 切换场景 */
function switchScene(type: AiWriteTypeEnum) {
  if (type === formData.value.type) {
    return
  }
  recordFormData[formData.value.type] = formData.value
  formData.value = recordFormData[type] || initData(type)
}

/** 示例：填入当前场景的示例表单 */
function handleExample() {
  const type = formData.value.type
  const { data: _data, sceneParams, ...form } = WRITE_EXAMPLE[type]
  const init = initData(type)
  formData.value = { ...init, ...form, sceneParams: { ...init.sceneParams, ...sceneParams } }
  emit('example', type)
}

/** 重置当前场景 */
function reset() {
  formData.value = initData(formData.value.type)
  emit('reset')
}

/** 前端校验：与服务端规则一致，服务端还会再校验；返回错误提示 */
function validate(): string | undefined {
  const { type, prompt, originalContent, sceneParams } = formData.value
  if (!modelId.value) {
    return '请选择对话模型'
  }
  if (originalLabel.value && !originalContent.trim()) {
    return `请输入${originalLabel.value}`
  }
  if (promptRequired.value && !prompt.trim()) {
    return `请输入${promptLabel.value}`
  }
  if (type === AiWriteTypeEnum.XIAOHONGSHU && !sceneParams?.audience?.trim()) {
    return '请输入目标受众'
  }
  if (type === AiWriteTypeEnum.TRANSLATE) {
    if (!sceneParams?.targetLanguage) {
      return '请选择目标语言'
    }
    if (sceneParams.targetLanguage === sceneParams.sourceLanguage) {
      return '目标语言不能与源语言相同'
    }
  }
  return undefined
}

/** 获得提交数据：调用方先通过 validate，模型已选择；不相关的字段由服务端按场景丢弃 */
function getSubmitData(): AiWriteGenerateReqVO {
  return { ...formData.value, modelId: modelId.value! }
}

/** 初始化 */
onMounted(() => {
  getModelList()
})

defineExpose({ validate, getSubmitData, reset })
</script>
