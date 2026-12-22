<!-- 短剧项目编辑页 -->
<script lang="ts" setup>
import type { AiDramaProjectDetailRespVO } from '@/api/ai/drama/project'

import { onHide, onShow, onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref, watch } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'

import { createDramaProject, getDramaProjectDetailMy } from '@/api/ai/drama/project'
import { navigateBackPlus } from '@/utils'
import { AiDramaProjectStatusEnum, AiDramaStepEnum, isAiDramaRunning } from '@/utils/constants'
import { parseId } from '@/utils/id'

import AssetStep from './modules/asset-step.vue'
import IdeaStep from './modules/idea-step.vue'
import ScriptStep from './modules/script-step.vue'
import StoryboardStep from './modules/storyboard-step.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const STEPS = [
  { label: '故事想法', value: AiDramaStepEnum.IDEA },
  { label: '剧本审阅', value: AiDramaStepEnum.SCRIPT },
  { label: '资产配置', value: AiDramaStepEnum.ASSET },
  { label: '分镜与成片', value: AiDramaStepEnum.STORYBOARD },
] // 步骤：故事想法 → 剧本审阅 → 资产配置 → 分镜与成片
const POLL_INTERVAL = 5000 // 生成中的轮询间隔（毫秒）

const dialog = useDialog()
const isCreate = computed(() => props.id == null)
const title = computed(() => isCreate.value ? '新建短剧' : detail.value?.project.name || '加载中') // 标题：新建，或项目名称
const detail = ref<AiDramaProjectDetailRespVO>()
const stepIndex = ref(0)
const step = computed(() => STEPS[stepIndex.value].value)
const running = computed(() => hasDramaRunning(detail.value)) // 是否有生成中的任务
let timer: ReturnType<typeof setInterval> | undefined // 轮询定时器
let polling = false // 本轮轮询是否在请求中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai/drama/index')
}

/** 进入项目时的步骤：按项目进度推断 */
function getDramaStep(data: AiDramaProjectDetailRespVO) {
  if (!data.script?.content) {
    return AiDramaStepEnum.IDEA
  }
  if (data.project.status === AiDramaProjectStatusEnum.SCRIPT_CHANGED) {
    return AiDramaStepEnum.SCRIPT
  }
  if (!data.storyboards.length) {
    return data.characters.length || data.locations.length ? AiDramaStepEnum.ASSET : AiDramaStepEnum.SCRIPT
  }
  return AiDramaStepEnum.STORYBOARD
}

/** 项目详情中是否有生成中的任务：出图、镜头视频、成片 */
function hasDramaRunning(data?: AiDramaProjectDetailRespVO) {
  if (!data) {
    return false
  }
  return isAiDramaRunning(data.project.composeStatus)
    || data.characters.some(character => character.appearances.some(item => isAiDramaRunning(item.status)))
    || data.locations.some(item => isAiDramaRunning(item.status))
    || data.visualAssets.some(item => isAiDramaRunning(item.status))
    || data.storyboards.some(item => isAiDramaRunning(item.videoStatus))
}

/** 加载项目详情：首次加载时按项目进度推断步骤 */
async function loadDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  const data = await getDramaProjectDetailMy(id)
  if (!detail.value) {
    stepIndex.value = STEPS.findIndex(item => item.value === getDramaStep(data))
  }
  detail.value = data
}

/** 切换步骤：只在前端切换，并刷新详情 */
async function goStep(value: number) {
  stepIndex.value = STEPS.findIndex(item => item.value === value)
  await loadDetail()
}

/** 点击步骤标签 */
async function handleStepChange() {
  await loadDetail()
}

/** 新建完成：进入该项目，进入后按项目进度推断步骤 */
function handleCreated(id: number) {
  uni.redirectTo({ url: `/pages-ai/drama/project/index?id=${id}` })
}

/** 打开画布：与分步读写同一项目，返回时刷新详情 */
function handleOpenCanvas() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({ url: `/pages-ai/drama/project/canvas/index?id=${id}` })
}

/** 从空白画布开始：只填写名称，创建草稿项目（不调用模型），进入该项目的画布；取消时不创建 */
async function handleCreateCanvas() {
  let name = ''
  try {
    const result = await dialog.prompt({
      title: '新建画布项目',
      msg: '输入项目名称，创建后进入空白画布',
      inputProps: { placeholder: '项目名称', maxlength: 64 },
      inputValidate: value => !!String(value ?? '').trim() || '项目名称不能为空',
    })
    name = String(result.value ?? '').trim()
  } catch {
    return
  }
  const id = await createDramaProject({ name })
  uni.redirectTo({ url: `/pages-ai/drama/project/canvas/index?id=${id}` })
}

/** 静默刷新详情：不提示加载中 */
async function pollDetail() {
  const id = parseId(props.id)
  if (polling || !id) {
    return
  }
  polling = true
  try {
    detail.value = await getDramaProjectDetailMy(id)
  } catch {
    // 静默轮询失败时等待下一轮，不打断当前操作
  } finally {
    polling = false
  }
}

/** 开始轮询 */
function startPolling() {
  if (!timer && running.value) {
    timer = setInterval(pollDetail, POLL_INTERVAL)
  }
}

/** 停止轮询 */
function stopPolling() {
  if (timer) {
    clearInterval(timer)
    timer = undefined
  }
}

watch(running, (value) => {
  stopPolling()
  if (value) {
    startPolling()
  }
})

let shown = false

/** 初始化 */
onMounted(() => {
  if (isCreate.value) {
    return
  }
  if (!parseId(props.id)) {
    return handleBack()
  }
  loadDetail()
})

/** 页面重新显示：从画布、镜头等页面返回时静默刷新详情，并恢复轮询 */
onShow(() => {
  if (shown && detail.value) {
    pollDetail()
  }
  shown = true
  startPolling()
})

/** 页面隐藏：暂停轮询 */
onHide(stopPolling)

/** 卸载 */
onUnload(stopPolling)
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <!-- 画布：已有项目进入画布；新建时从空白画布开始 -->
          <text v-if="!isCreate" class="text-28rpx text-[#333]" @click="handleOpenCanvas">画布</text>
          <text v-else class="text-28rpx text-[#333]" @click="handleCreateCanvas">空白画布</text>
        </view>
      </template>
      <template #title>
        <view class="mx-auto max-w-280rpx truncate">
          {{ title }}
        </view>
      </template>
    </wd-navbar>

    <!-- 步骤 -->
    <view class="bg-white">
      <wd-tabs v-model="stepIndex" shrink @change="handleStepChange">
        <wd-tab
          v-for="(item, index) in STEPS"
          :key="item.value"
          :title="item.label"
          :disabled="isCreate && index > 0"
        />
      </wd-tabs>
    </view>
    <view v-if="running" class="bg-[#f0f7ff] px-24rpx py-12rpx text-24rpx text-[#1677ff]">
      生成中，每 5 秒自动刷新
    </view>

    <!-- 新建：只有故事想法，保存或生成后进入该项目 -->
    <IdeaStep v-if="isCreate" @created="handleCreated" />

    <!-- 加载中 -->
    <view v-else-if="!detail" class="flex justify-center py-80rpx">
      <wd-loading />
    </view>

    <!-- 项目步骤 -->
    <template v-else>
      <IdeaStep
        v-if="step === AiDramaStepEnum.IDEA"
        :detail="detail"
        @refresh="loadDetail"
        @next="goStep"
      />
      <ScriptStep
        v-else-if="step === AiDramaStepEnum.SCRIPT"
        :detail="detail"
        @refresh="loadDetail"
        @next="goStep"
      />
      <AssetStep
        v-else-if="step === AiDramaStepEnum.ASSET"
        :detail="detail"
        @refresh="loadDetail"
        @next="goStep"
      />
      <StoryboardStep
        v-else
        :detail="detail"
        @refresh="loadDetail"
      />
    </template>
  </view>
</template>
