<template>
  <view class="p-24rpx">
    <view class="mb-20rpx">
      <view class="text-32rpx text-[#333] font-semibold">
        AI 语音识别
      </view>
      <view class="mt-6rpx text-24rpx text-[#999]">
        音频转文字：上传音频或录音，识别后可直接复制
      </view>
    </view>

    <!-- 识别模型 -->
    <view class="overflow-hidden rounded-12rpx bg-white shadow-sm">
      <wd-cell
        title="识别模型"
        :value="selectedModel?.name || (modelLoaded ? '暂无可用的语音识别模型' : '加载中...')"
        is-link
        center
        @click="openModelPicker"
      />
    </view>
    <view v-if="modelLoaded && models.length === 0" class="px-8rpx pt-12rpx text-22rpx text-[#fa8c16] leading-34rpx">
      暂无可用的语音识别模型，请联系管理员配置
    </view>

    <!-- 音频 -->
    <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
      <view class="mb-16rpx flex items-center justify-between gap-16rpx">
        <text class="text-28rpx text-[#333] font-semibold">音频</text>
        <text class="text-22rpx text-[#999]">当前模型最长 {{ maxSeconds }} 秒</text>
      </view>
      <!-- #ifdef H5 -->
      <view
        class="flex flex-col items-center justify-center gap-12rpx border-2rpx border-[#d9d9d9] rounded-12rpx border-dashed bg-[#fafafa] py-40rpx text-[#999]"
        @click="chooseAudio"
      >
        <wd-icon name="upload" size="56rpx" color="#1677ff" />
        <text class="text-26rpx">点击选择音频文件</text>
        <text class="text-22rpx">支持 mp3、wav、m4a 等常见格式，识别时转为 16k WAV 后上传</text>
      </view>
      <!-- #endif -->
      <!-- #ifndef H5 -->
      <view class="rounded-12rpx bg-[#fafafa] px-20rpx py-16rpx text-22rpx text-[#999] leading-34rpx">
        小程序端通过录音输入，直接录制 16k 单声道 WAV
      </view>
      <!-- #endif -->
      <!-- 录音 -->
      <wd-button
        class="mt-20rpx"
        block
        :type="recording ? 'danger' : 'primary'"
        variant="plain"
        :disabled="recognizing || !modelId"
        @click="handleRecord"
      >
        {{ recording ? `停止录音（${recordSeconds} / ${maxSeconds} 秒）` : '开始录音' }}
      </wd-button>
      <!-- 音频试听：本地音频优先，否则使用记录的音频地址 -->
      <view v-if="audioSrc" class="mt-20rpx">
        <AsrAudioPlayer :src="audioSrc" :name="audioName" />
      </view>
    </view>

    <!-- 识别 -->
    <view class="mt-24rpx">
      <wd-button block type="primary" :loading="recognizing" :disabled="!audio || !modelId || recording" @click="recognize">
        {{ recognizing ? '识别中' : record || requestError ? '重新识别' : '开始识别' }}
      </wd-button>
      <view v-if="audioSrc && !audio" class="mt-12rpx text-center text-22rpx text-[#999]">
        识别记录不含本地音频，请重新选择音频或录音后再识别
      </view>
    </view>

    <!-- 识别结果 -->
    <view class="mt-24rpx rounded-12rpx bg-white p-24rpx shadow-sm">
      <view class="mb-16rpx flex flex-wrap items-center gap-12rpx">
        <text class="text-28rpx text-[#333] font-semibold">识别结果</text>
        <text v-if="phase === 'success'" class="text-22rpx text-[#999]">{{ resultMeta }}</text>
      </view>

      <!-- 空状态、待识别 -->
      <view v-if="phase === 'empty' || phase === 'ready'" class="py-40rpx text-center text-26rpx text-[#999]">
        {{ phase === 'empty' ? '选择识别模型，上传音频或录音后，点击「开始识别」' : audio ? '音频已就绪，点击「开始识别」' : '请重新上传音频或录音后再识别' }}
      </view>
      <!-- 识别中 -->
      <view v-else-if="phase === 'recognizing'" class="flex flex-col items-center gap-16rpx py-40rpx text-26rpx text-[#999]">
        <wd-loading size="48rpx" />
        <text>正在识别，请稍候…</text>
      </view>
      <!-- 识别失败：失败原因按纯文本展示 -->
      <view v-else-if="phase === 'fail'" class="py-24rpx">
        <view class="text-center text-28rpx text-[#f5222d] font-semibold">
          识别失败
        </view>
        <view class="mt-12rpx whitespace-pre-wrap break-all rounded-8rpx bg-[#fff1f0] px-20rpx py-12rpx text-24rpx text-[#f5222d] leading-36rpx">
          {{ record?.errorMessage || requestError }}
        </view>
        <view class="mt-20rpx flex justify-center">
          <wd-button v-if="audio" size="small" type="primary" :disabled="!modelId" @click="recognize">
            重试
          </wd-button>
          <text v-else class="text-24rpx text-[#999]">请重新上传音频或录音</text>
        </view>
      </view>
      <!-- 识别成功：只展示识别出的原文 -->
      <template v-else>
        <view v-if="text" class="min-h-240rpx whitespace-pre-wrap break-all text-28rpx text-[#333] leading-44rpx">
          <text user-select>{{ text }}</text>
        </view>
        <view v-else class="py-40rpx text-center text-26rpx text-[#999]">
          音频中没有识别到文字
        </view>
        <view class="mt-12rpx flex justify-between text-22rpx text-[#999]">
          <text>共 {{ text.length }} 字</text>
          <text>重新识别会新增一条记录</text>
        </view>
        <view class="mt-20rpx flex flex-wrap justify-end gap-16rpx">
          <wd-button size="small" type="primary" variant="plain" :disabled="!text" @click="handleCopy">
            复制
          </wd-button>
          <!-- #ifdef H5 -->
          <wd-button size="small" variant="plain" :disabled="!text" @click="handleDownload">
            下载 TXT
          </wd-button>
          <!-- #endif -->
        </view>
      </template>
    </view>

    <!-- 识别模型选择 -->
    <wd-action-sheet
      v-model="modelPickerVisible"
      :actions="modelActions"
      title="选择识别模型"
      root-portal
      :z-index="30"
      @select="handleModelSelect"
    />
  </view>
</template>

<script lang="ts" setup>
import type { AiAsrRespVO } from '@/api/ai1/asr'
import type { AiModelRespVO } from '@/api/ai1/model/model'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { recognizeAsr } from '@/api/ai1/asr'
import { getSimpleModelList } from '@/api/ai1/model/model'
import { getDictLabel } from '@/hooks/useDict'
import { ASR_SAMPLE_RATE, convertToWav, getAsrMaxSeconds, startWavRecorder } from '@/pages-ai1/utils/asr'
import { AiAsrStatusEnum, AiModelTypeEnum, DICT_TYPE } from '@/utils/constants'
import { formatDate } from '@/utils/date'
import { downloadTextFileH5 } from '@/utils/download'
import { uploadFileFromPath } from '@/utils/uploadFile'
// #ifdef H5
import type { WavRecorder } from '@/pages-ai1/utils/asr'
// #endif
import AsrAudioPlayer from '../components/asr-audio-player.vue'

/** 当前音频：H5 为文件或录音的 Blob，小程序为录音的 WAV 临时路径 */
interface AsrAudio {
  blob?: Blob // H5：选择的文件，或录音转好的 WAV
  path?: string // 小程序：录音临时路径，已经是 16k WAV
}

const toast = useToast()
const MAX_FILE_SIZE = 50 * 1024 * 1024 // 选择音频的最大字节数：在浏览器解码，避免过大

// ========== 识别模型 ==========

const models = ref<AiModelRespVO[]>([]) // 可用的语音识别模型
const modelLoaded = ref(false) // 模型是否已加载
const modelId = ref<number>() // 当前模型编号
const modelPickerVisible = ref(false) // 模型选择显示状态
const recognizing = ref(false) // 识别中
const recording = ref(false) // 是否正在录音
const selectedModel = computed(() => models.value.find(item => item.id === modelId.value)) // 当前模型
const maxSeconds = computed(() => getAsrMaxSeconds(selectedModel.value?.platform)) // 当前模型的最长音频时长
const modelActions = computed(() => models.value.map(item => ({
  name: item.name,
  description: getDictLabel(DICT_TYPE.AI_PLATFORM, item.platform) || item.platform,
  color: item.id === modelId.value ? '#1677ff' : undefined,
  value: item.id,
}))) // 模型选项

/** 加载语音识别模型：默认选中第一个 */
async function getModelList() {
  try {
    models.value = (await getSimpleModelList(AiModelTypeEnum.ASR)) || []
    modelId.value = models.value[0]?.id
  } finally {
    modelLoaded.value = true
  }
}

/** 打开模型选择：录音、识别中不允许切换 */
function openModelPicker() {
  if (recording.value || recognizing.value || models.value.length === 0) {
    return
  }
  modelPickerVisible.value = true
}

/** 选择模型 */
function handleModelSelect({ item }: { item: { value: number } }) {
  modelId.value = item.value
}

// ========== 工作台状态 ==========

const audio = ref<AsrAudio>() // 当前音频；打开记录后为空，重新识别需要重新选择
const audioName = ref('') // 音频名称，用于展示、下载的文件名
const localSrc = ref<string>() // 本地试听地址：H5 为 blob 地址，小程序为临时路径
const fileUrl = ref<string>() // 当前音频转 WAV、上传到文件服务后的地址
const record = ref<AiAsrRespVO>() // 当前识别记录
const requestError = ref<string>() // 请求失败（未生成识别记录）的提示

const audioSrc = computed(() => localSrc.value || record.value?.audioUrl) // 试听：本地音频优先，否则使用记录的音频地址
const phase = computed(() => { // 当前阶段
  if (recognizing.value) {
    return 'recognizing'
  }
  if (record.value) {
    return record.value.status === AiAsrStatusEnum.SUCCESS ? 'success' : 'fail'
  }
  if (requestError.value) {
    return 'fail'
  }
  return audioSrc.value ? 'ready' : 'empty'
})
const text = computed(() => record.value?.originalText ?? '') // 识别出的原文
const currentId = computed(() => record.value?.id) // 当前记录编号
/** 结果说明：识别模型、耗时 */
const resultMeta = computed(() => {
  const current = record.value
  if (!current) {
    return ''
  }
  const duration = current.duration ? ` · ${(current.duration / 1000).toFixed(1)} 秒` : ''
  return `${current.modelName || ''}${duration}`
})

/** 释放 H5 本地试听地址 */
function revokeLocalSrc() {
  // #ifdef H5
  if (localSrc.value) {
    URL.revokeObjectURL(localSrc.value)
  }
  // #endif
  localSrc.value = undefined
}

/** 重置结果区 */
function resetResult() {
  recognizing.value = false
  record.value = undefined
  requestError.value = undefined
}

/** 切换音频：清空上一次的识别结果 */
function setAudio(value: AsrAudio, name: string) {
  resetResult()
  revokeLocalSrc()
  audio.value = value
  audioName.value = name
  fileUrl.value = undefined
  // #ifdef H5
  localSrc.value = value.blob ? URL.createObjectURL(value.blob) : undefined
  // #endif
  // #ifndef H5
  localSrc.value = value.path
  // #endif
}

/** 切换模型：各模型的时长上限不同，重新识别时重新转换、上传 */
watch(modelId, () => {
  fileUrl.value = undefined
})

// ========== 选择音频（H5） ==========

/** 选择音频文件：仅 H5 可在浏览器解码转码 */
function chooseAudio() {
  // #ifdef H5
  if (recording.value || recognizing.value) {
    return
  }
  uni.chooseFile({
    count: 1,
    extension: ['.mp3', '.wav', '.m4a', '.aac', '.ogg', '.opus', '.webm', '.flac'],
    success: (res) => {
      const file = (res.tempFiles as any[])[0] as File
      if (!file) {
        return
      }
      if (file.type && !file.type.startsWith('audio/') && !/\.(?:mp3|wav|m4a|aac|ogg|opus|webm|flac)$/i.test(file.name)) {
        toast.warning('请选择音频文件')
        return
      }
      if (file.size > MAX_FILE_SIZE) {
        toast.warning('音频文件不能超过 50 MB')
        return
      }
      setAudio({ blob: file }, file.name)
    },
  })
  // #endif
}

// ========== 录音 ==========

const recordSeconds = ref(0) // 已录音的秒数
let recordTimer: ReturnType<typeof setInterval> | undefined // 计时，达到最长时长后自动停止
// #ifdef H5
let h5Recorder: WavRecorder | undefined // H5 录音器
// #endif
// #ifndef H5
let mpRecorder: UniApp.RecorderManager | undefined // 小程序录音管理器
let mpRecordCancelled = false // 是否放弃本次录音
// #endif

/** 点击录音：未录音时开始，录音中时停止 */
async function handleRecord() {
  if (recording.value) {
    await stopRecord()
    return
  }
  const limit = maxSeconds.value
  // #ifdef H5
  try {
    h5Recorder = await startWavRecorder(limit)
  } catch {
    toast.error('无法使用麦克风，请检查浏览器的麦克风权限')
    return
  }
  // #endif
  // #ifndef H5
  startMpRecorder(limit)
  // #endif
  recording.value = true
  recordSeconds.value = 0
  recordTimer = setInterval(() => {
    recordSeconds.value++
    if (recordSeconds.value >= limit) {
      stopRecord()
    }
  }, 1000)
}

// #ifndef H5
/** 小程序开始录音：直接录制 16k 单声道 WAV，duration 兜底截断 */
function startMpRecorder(limit: number) {
  if (!mpRecorder) {
    mpRecorder = uni.getRecorderManager()
    mpRecorder.onStop((res) => {
      clearInterval(recordTimer)
      recording.value = false
      if (mpRecordCancelled) {
        mpRecordCancelled = false
        return
      }
      setAudio({ path: res.tempFilePath }, `录音-${formatDate(new Date(), 'YYYYMMDDHHmmss')}.wav`)
    })
    mpRecorder.onError(() => {
      clearInterval(recordTimer)
      recording.value = false
      toast.error('无法使用麦克风，请检查麦克风权限')
    })
  }
  mpRecordCancelled = false
  mpRecorder.start({
    duration: limit * 1000,
    sampleRate: ASR_SAMPLE_RATE,
    numberOfChannels: 1,
    format: 'wav',
  } as any)
}
// #endif

/** 停止录音：录音转为 WAV 后作为当前音频，不自动识别 */
async function stopRecord() {
  clearInterval(recordTimer)
  // #ifdef H5
  const current = h5Recorder
  if (!current) {
    return
  }
  h5Recorder = undefined
  recording.value = false
  try {
    setAudio({ blob: await current.stop() }, `录音-${formatDate(new Date(), 'YYYYMMDDHHmmss')}.wav`)
  } catch {
    toast.error('录音处理失败，请重新录音')
  }
  // #endif
  // #ifndef H5
  mpRecorder?.stop()
  // #endif
}

// ========== 识别 ==========

/** 准备待上传的 WAV：H5 在浏览器转码并校验时长，返回 blob 地址；小程序录音已是 16k WAV */
async function prepareWav(current: AsrAudio): Promise<string> {
  // #ifdef H5
  return URL.createObjectURL(await convertToWav(current.blob!, maxSeconds.value))
  // #endif
  // #ifndef H5
  return current.path!
  // #endif
}

/** 开始识别 */
async function recognize() {
  if (!audio.value || !selectedModel.value?.id) {
    return
  }
  const currentAudio = audio.value // 响应式代理：用于判断识别期间是否已切换音频或打开记录
  const currentModelId = selectedModel.value.id
  resetResult()
  recognizing.value = true
  try {
    // 1. 先转为 16k 单声道 WAV 并上传：时长超过当前模型上限时报错；同一段音频重试时，复用已上传的地址
    if (!fileUrl.value) {
      let wavPath: string
      try {
        wavPath = await prepareWav(currentAudio)
      } catch (e: any) {
        toast.error(e?.message || '音频处理失败')
        return
      }
      const name = `${(audioName.value || 'asr').replace(/\.[^.]+$/, '')}.wav`
      let url: string
      try {
        url = await uploadFileFromPath(wavPath, undefined, 'audio/wav', name)
      } finally {
        // #ifdef H5
        URL.revokeObjectURL(wavPath)
        // #endif
      }
      if (audio.value !== currentAudio) {
        return
      }
      fileUrl.value = url
    }
    // 2. 识别：成功、失败都会生成一条记录
    const data = await recognizeAsr({ modelId: currentModelId, fileUrl: fileUrl.value })
    // 识别期间切换了音频或打开了记录，不覆盖当前内容
    if (audio.value !== currentAudio) {
      return
    }
    record.value = data
  } catch {
    if (audio.value === currentAudio) {
      requestError.value = '识别请求失败，请检查音频和识别模型后重试'
    }
  } finally {
    if (audio.value === currentAudio) {
      recognizing.value = false
    }
  }
}

// ========== 复制、下载 ==========

/** 复制识别结果 */
function handleCopy() {
  uni.setClipboardData({
    data: text.value,
    success: () => toast.success('复制成功'),
  })
}

/** 下载识别结果为 TXT：仅 H5 支持浏览器下载 */
function handleDownload() {
  // #ifdef H5
  const name = (audioName.value || record.value?.fileName || 'asr').replace(/\.[^.]+$/, '')
  downloadTextFileH5(text.value, `${name}.txt`)
  // #endif
}

// ========== 识别记录 ==========

/** 打开记录：展示识别结果；没有本地音频，重新识别需要重新上传或录音 */
function openRecord(item: AiAsrRespVO) {
  if (item.id === record.value?.id) {
    return
  }
  resetResult()
  revokeLocalSrc()
  audio.value = undefined
  fileUrl.value = undefined
  audioName.value = item.fileName
  record.value = item
}

/** 删除的是当前记录时，结果区回到待识别 */
function handleDeleted(id: number) {
  if (record.value?.id !== id) {
    return
  }
  resetResult()
  if (!audio.value) {
    audioName.value = ''
  }
}

/** 初始化 */
onMounted(() => {
  getModelList()
})

/** 销毁：放弃进行中的录音，释放麦克风和试听地址 */
onBeforeUnmount(() => {
  clearInterval(recordTimer)
  // #ifdef H5
  h5Recorder?.cancel()
  // #endif
  // #ifndef H5
  if (recording.value) {
    mpRecordCancelled = true
    mpRecorder?.stop()
  }
  // #endif
  revokeLocalSrc()
})

defineExpose({ currentId, openRecord, handleDeleted })
</script>
