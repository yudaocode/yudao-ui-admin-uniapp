<script lang="ts" setup>
import type { AiSpeechRespVO } from '@/api/ai1/speech'
import type { SpeechModel } from '@/pages-ai1/utils/speech'

import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref, watch } from 'vue'

import { generateSpeech } from '@/api/ai1/speech'
import { getDictLabel } from '@/hooks/useDict'
import { getSpeechFormatLabel } from '@/pages-ai1/utils/format'
import { getSpeechTextLength, SPEECH_TEXT_UNIT_GBK } from '@/pages-ai1/utils/speech'
import { DICT_TYPE } from '@/utils/constants'

const props = defineProps<{
  models: SpeechModel[] // 可用的语音模型
  modelLoading: boolean // 模型加载中
}>()

const emit = defineEmits<{
  submitted: [id: number] // 提交成功
}>()

const toast = useToast()
const submitting = ref(false)
const modelPickerVisible = ref(false)
const formData = ref({
  modelId: undefined as number | undefined,
  inputText: '',
  voice: '',
  format: '',
  speed: 1, // 语速：模型不支持调节时不提交
})

const currentModel = computed(() => props.models.find(item => item.id === formData.value.modelId))
const minSpeed = computed(() => Number(currentModel.value?.minSpeed ?? 1))
const maxSpeed = computed(() => Number(currentModel.value?.maxSpeed ?? 1))
const speedFixed = computed(() => minSpeed.value === maxSpeed.value)
const textLength = computed(() => getSpeechTextLength(formData.value.inputText, currentModel.value?.textUnit))
const textOverflow = computed(() => !!currentModel.value && textLength.value > currentModel.value.maxTextLength)
const modelActions = computed(() => props.models.map(item => ({
  name: item.name,
  description: getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) || item.platform,
  color: item.id === formData.value.modelId ? '#1677ff' : undefined,
  value: item.id,
})))

/**
 * 切换模型：音色、格式不在新模型的可选范围时，换为默认值；语速超出范围时取最近的边界
 *
 * @param keep 尽量保留的参数（再次生成时带入）
 */
function applyModel(keep?: { voice?: string, format?: string, speed?: number }) {
  const model = currentModel.value
  if (!model) {
    return
  }
  const voice = keep?.voice ?? formData.value.voice
  const keepVoice = !!keep?.voice || model.voices.some(item => item.value === voice)
  formData.value.voice = keepVoice ? voice : model.voices[0]?.value || ''
  const format = keep?.format ?? formData.value.format
  formData.value.format = model.formats.includes(format) ? format : model.formats[0]
  const speed = keep?.speed ?? formData.value.speed ?? 1
  formData.value.speed = Math.min(Math.max(speed, minSpeed.value), maxSpeed.value)
}

/** 选择模型 */
function handleModelSelect({ item }: { item: { value: number } }) {
  formData.value.modelId = item.value
  applyModel()
}

/** 模型加载后：默认选中第一个；当前模型已不可用时也换为第一个 */
watch(() => props.models, (models) => {
  if (models.length > 0 && !currentModel.value) {
    formData.value.modelId = models[0].id
    applyModel()
  }
}, { immediate: true })

/** 校验表单：返回错误提示 */
function validate(): string | undefined {
  if (!formData.value.modelId) {
    return '模型不能为空'
  }
  if (!formData.value.inputText.trim()) {
    return '朗读文本不能为空'
  }
  const voice = formData.value.voice.trim()
  if (!voice) {
    return '音色不能为空'
  }
  if (voice.length > 64) {
    return '音色不能超过 64 个字符'
  }
  if (!formData.value.format) {
    return '音频格式不能为空'
  }
  return undefined
}

/** 提交 */
async function submit() {
  const error = validate()
  if (error) {
    toast.warning(error)
    return
  }
  if (textOverflow.value) {
    toast.warning('朗读文本超过模型的上限，请缩短后再试')
    return
  }
  submitting.value = true
  try {
    const id = await generateSpeech({
      modelId: formData.value.modelId!,
      inputText: formData.value.inputText,
      voice: formData.value.voice.trim(),
      format: formData.value.format,
      speed: speedFixed.value ? undefined : Number((formData.value.speed ?? 1).toFixed(2)),
    })
    toast.success('已提交，生成完成后可在「我的语音」中播放')
    emit('submitted', id)
  } finally {
    submitting.value = false
  }
}

/** 再次生成：带入文本、音色、格式、语速；原模型已不可用时保留当前模型 */
function fill(speech: AiSpeechRespVO) {
  const available = props.models.some(item => item.id === speech.modelId)
  if (available) {
    formData.value.modelId = speech.modelId
  } else {
    toast.warning('原模型已不可用，已保留当前模型')
  }
  formData.value.inputText = speech.inputText
  applyModel(available ? { voice: speech.voice, format: speech.format, speed: speech.speed } : undefined)
}

defineExpose({ fill })
</script>

<template>
  <view class="p-24rpx">
    <view class="mb-20rpx">
      <view class="text-32rpx text-[#333] font-semibold">
        语音合成
      </view>
      <view class="mt-6rpx text-24rpx text-[#999]">
        文字转语音：提交后在「我的语音」中播放
      </view>
    </view>

    <!-- 模型加载中 / 无模型 -->
    <view v-if="modelLoading" class="flex justify-center rounded-12rpx bg-white py-80rpx shadow-sm">
      <wd-loading size="48rpx" />
    </view>
    <view v-else-if="models.length === 0" class="rounded-12rpx bg-white px-32rpx py-60rpx text-center text-26rpx text-[#999] leading-40rpx shadow-sm">
      暂无可用的语音模型，请在「AI 模型」中添加类型为「音频」的模型，并配置对应平台的密钥
    </view>

    <template v-else>
      <!-- 模型 -->
      <view class="overflow-hidden rounded-12rpx bg-white shadow-sm">
        <wd-cell title="模型" :value="currentModel?.name || '请选择模型'" is-link center @click="modelPickerVisible = true" />
      </view>
      <view v-if="currentModel?.async" class="px-8rpx pt-12rpx text-22rpx text-[#999] leading-34rpx">
        长文本异步合成：提交后排队生成，通常数分钟内完成，结果保留 24 小时内可查询
      </view>

      <!-- 朗读文本 -->
      <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          朗读文本
        </view>
        <wd-textarea
          v-model="formData.inputText"
          placeholder="请输入要朗读的文本"
          :maxlength="-1"
          custom-class="rounded-12rpx bg-[#f7f8fa]"
        />
        <view class="mt-6rpx text-right text-22rpx" :class="textOverflow ? 'text-[#f5222d]' : 'text-[#999]'">
          {{ textLength }}<text v-if="currentModel?.maxTextLength != null"> / {{ currentModel.maxTextLength }}</text>
          {{ currentModel?.textUnit === SPEECH_TEXT_UNIT_GBK ? 'GBK 字节（估算）' : '字' }}
        </view>
      </view>

      <!-- 音色：可选推荐音色，也可输入服务商的其它音色 -->
      <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          音色
        </view>
        <wd-input v-model="formData.voice" placeholder="请选择或输入音色" :maxlength="64" clearable />
        <view class="mt-16rpx flex flex-wrap gap-16rpx">
          <view
            v-for="item in currentModel?.voices || []"
            :key="item.value"
            class="rounded-8rpx px-20rpx py-10rpx text-24rpx"
            :class="formData.voice === item.value ? 'bg-[#1677ff] text-white' : 'bg-[#f5f5f5] text-[#666]'"
            @click="formData.voice = item.value"
          >
            {{ item.name }}（{{ item.value }}）
          </view>
        </view>
        <view class="mt-12rpx text-22rpx text-[#999] leading-34rpx">
          可输入服务商的其它音色{{ currentModel?.async ? '，腾讯云为数字 VoiceType' : '' }}
        </view>
      </view>

      <!-- 音频格式 -->
      <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          音频格式
        </view>
        <wd-radio-group v-model="formData.format" type="button" custom-class="flex flex-wrap gap-16rpx">
          <wd-radio v-for="item in currentModel?.formats || []" :key="item" :value="item">
            {{ getSpeechFormatLabel(item) }}
          </wd-radio>
        </wd-radio-group>
      </view>

      <!-- 语速 -->
      <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          语速
        </view>
        <view class="flex items-center gap-24rpx">
          <view class="min-w-0 flex-1">
            <wd-slider
              v-model="formData.speed"
              :min="minSpeed"
              :max="maxSpeed"
              :step="0.1"
              :disabled="speedFixed"
              popover-visible="never"
            />
          </view>
          <wd-input-number
            v-model="formData.speed"
            :min="minSpeed"
            :max="maxSpeed"
            :step="0.1"
            :precision="2"
            :disabled="speedFixed"
            input-width="100rpx"
          />
        </view>
        <view class="mt-12rpx text-22rpx text-[#999]">
          {{ speedFixed ? '该模型不支持调节语速' : `范围 ${minSpeed} ~ ${maxSpeed} 倍` }}
        </view>
      </view>

      <!-- 提交 -->
      <view class="mt-24rpx">
        <wd-button block type="primary" :loading="submitting" :disabled="textOverflow" @click="submit">
          生成语音
        </wd-button>
      </view>
    </template>

    <!-- 模型选择 -->
    <wd-action-sheet
      v-model="modelPickerVisible"
      :actions="modelActions"
      title="选择模型"
      root-portal
      :z-index="30"
      @select="handleModelSelect"
    />
  </view>
</template>
