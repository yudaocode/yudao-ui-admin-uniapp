<script lang="ts" setup>
import type { DramaCanvasData, DramaCanvasDocument, DramaCanvasKind, DramaCanvasNode, DramaImagePurpose } from '../canvas'
import type { AiDramaProjectDetailRespVO } from '@/api/ai/drama/project'
import type { AiModelRespVO } from '@/api/ai/model/model'

import { computed, ref, watch } from 'vue'

import { useToast } from '@wot-ui/ui/components/wd-toast'

import { getSelectedImageUrl } from '@/pages-ai/utils'
import { AiDramaStatusEnum, DICT_TYPE, getVideoModelCapability } from '@/utils/constants'
import { toFiniteNumber } from '@/utils/number'

import {
  DRAMA_CANVAS_LABELS,
  DRAMA_IMAGE_PURPOSES,
  getDramaCanvasDownstreamKinds,
  getDramaConnectionIssue,
} from '../canvas'

const props = defineProps<{
  node?: DramaCanvasNode // 编辑的节点：为空时关闭
  doc: DramaCanvasDocument // 画布文档
  detail: AiDramaProjectDetailRespVO // 项目详情
  imageModels: AiModelRespVO[] // 绘画模型
  videoModels: AiModelRespVO[] // 视频模型
  voiceModels: AiModelRespVO[] // 语音模型
  busy: boolean // 是否执行中
}>()

const emit = defineEmits<{
  'close': []
  'patch': [data: Partial<DramaCanvasData>] // 修改节点数据
  'sync': [] // 保存到项目
  'generate': [] // 保存并生成
  'plan': [] // 拆分分镜
  'select-image': [index: number] // 选用候选图
  'remove-edge': [id: string] // 断开连线
  'add-input': [sourceId: string] // 连接输入节点
  'add-downstream': [kind: DramaCanvasKind] // 创建下游节点并连线
  'open-node': [id: string] // 打开另一个节点
  'open-shot': [storyboardId: number] // 打开镜头编辑
  'open-director': [] // 打开 3D 导演
  'clone': [] // 复制节点
  'remove': [] // 移除节点
}>()

const CONTENT_LABELS: Record<DramaCanvasKind, string> = {
  text: '内容',
  script: '剧本正文',
  image: '备注',
  video: '画面描述',
  audio: '样音文本',
  previs: '预演说明',
  group: '',
}
const PROMPT_LABELS: Partial<Record<DramaCanvasKind, string>> = {
  script: '打磨意见',
  image: '图片描述',
  video: '视频提示词',
  audio: '声音描述',
}
const GENERATE_LABELS: Partial<Record<DramaCanvasKind, string>> = {
  script: '保存并打磨',
  image: '保存并出图',
  video: '保存并生成视频',
  audio: '保存并合成样音',
}
const BUSINESS_LABELS: Partial<Record<DramaCanvasKind, string>> = {
  script: '项目剧本',
  image: '项目资产',
  video: '项目镜头',
  audio: '角色声音',
}

const toast = useToast()
const SHEET_Z_INDEX = 20 // 选择面板层级：高于节点编辑弹窗（默认 10）
const inputVisible = ref(false) // 输入节点选择
const downstreamVisible = ref(false) // 下游节点种类选择

/** 切换编辑的节点、关闭编辑时，一并关闭选择面板，不残留在根节点上 */
watch(() => props.node?.id, () => {
  inputVisible.value = false
  downstreamVisible.value = false
})

/** 修改节点数据：由画布页写入文档 */
function patch(data: Partial<DramaCanvasData>) {
  emit('patch', data)
}

const generateLabel = computed(() => props.node?.kind === 'video' && props.node.data.business
  ? '生成新版本'
  : GENERATE_LABELS[props.node!.kind]) // 执行按钮：已保存为镜头的视频节点，再次生成即生成新版本

const modelOptions = computed(() => {
  const node = props.node
  if (node?.kind === 'image' && node.data.purpose !== 'frame') {
    return props.imageModels
  }
  if (node?.kind === 'video') {
    return props.videoModels
  }
  return node?.kind === 'audio' ? props.voiceModels : []
})
const modelColumns = computed(() => modelOptions.value.map(item => ({ label: item.name || String(item.id), value: item.id })))

const resolutions = computed(() => {
  const model = props.videoModels.find(item => item.id === props.node?.data.modelId)
  return model ? getVideoModelCapability(model.platform, model.model).resolutions : []
})

const inputs = computed(() => props.doc.edges
  .filter(edge => edge.target === props.node?.id)
  .map(edge => ({ edge, node: props.doc.nodes.find(item => item.id === edge.source)! }))
  .filter(item => item.node))
const outputs = computed(() => props.doc.edges
  .filter(edge => edge.source === props.node?.id)
  .map(edge => ({ edge, node: props.doc.nodes.find(item => item.id === edge.target)! }))
  .filter(item => item.node))
const groupChildren = computed(() => props.doc.nodes.filter(item => item.parentId === props.node?.id))
const acceptsInput = computed(() => !!props.node && !['text', 'group'].includes(props.node.kind))

const inputCandidates = computed(() => props.node
  ? props.doc.nodes.filter(item => item.kind !== 'group' && !getDramaConnectionIssue(props.doc, item.id, props.node!.id))
  : []) // 可连接的输入节点：按连线规则校验通过的
const inputActions = computed(() => inputCandidates.value.map(item => ({
  name: `${DRAMA_CANVAS_LABELS[item.kind]} · ${item.data.title}`,
  value: item.id,
})))
const downstreamActions = computed(() => props.node
  ? getDramaCanvasDownstreamKinds(props.node.kind).map(kind => ({ name: DRAMA_CANVAS_LABELS[kind], value: kind }))
  : [])

/** 打开输入节点选择 */
function handleOpenInputs() {
  if (!inputCandidates.value.length) {
    toast.warning('没有可以连接的输入节点')
    return
  }
  inputVisible.value = true
}

/** 选择输入节点 */
function handleInputSelect({ item }: { item: { value: string } }) {
  emit('add-input', item.value)
}

/** 打开下游节点创建菜单 */
function handleOpenDownstream() {
  if (!downstreamActions.value.length) {
    toast.warning(props.node?.kind === 'previs'
      ? '预演不直接作为输入：请在 3D 导演中导出视频，加入动作参考后在镜头中选用'
      : '该节点没有可创建的下游节点')
    return
  }
  downstreamVisible.value = true
}

/** 选择要创建的下游节点 */
function handleDownstreamSelect({ item }: { item: { value: DramaCanvasKind } }) {
  emit('add-downstream', item.value)
}

// ========== 关联的业务数据 ==========

const businessImage = computed(() => {
  const business = props.node?.data.business
  if (props.node?.kind !== 'image' || !business) {
    return undefined
  }
  if (business.type === 'character') {
    return props.detail.characters
      .find(item => item.id === business.id)
      ?.appearances
      .find(item => item.id === business.appearanceId)
  }
  if (business.type === 'location') {
    return props.detail.locations.find(item => item.id === business.id)
  }
  return undefined
}) // 关联的角色形象、场景：候选图、选用
const candidates = computed(() => businessImage.value?.imageUrls || [])
const selectedIndex = computed(() => businessImage.value?.selectedIndex)
const storyboard = computed(() => {
  const business = props.node?.data.business
  return business?.type === 'storyboard' ? props.detail.storyboards.find(item => item.id === business.id) : undefined
})
const propAsset = computed(() => {
  const business = props.node?.data.business
  return business?.type === 'prop' ? props.detail.visualAssets.find(item => item.id === business.id) : undefined
})

const imageUrl = computed(() => {
  if (businessImage.value) {
    return getSelectedImageUrl(businessImage.value.imageUrls, businessImage.value.selectedIndex) || props.node?.data.url
  }
  return propAsset.value?.imageUrl || props.node?.data.url
}) // 图片：选用的候选图，其次道具图、节点图片

const businessStatus = computed(() => storyboard.value?.videoStatus ?? businessImage.value?.status ?? propAsset.value?.status) // 关联的业务状态：镜头按视频状态，其它按图片状态

const businessText = computed(() => {
  const business = props.node?.data.business
  if (!business) {
    return props.node && BUSINESS_LABELS[props.node.kind] ? '未保存到项目' : ''
  }
  if (business.type === 'script') {
    return business.id === props.detail.script?.id ? `剧本 #${business.id}（当前版本）` : `剧本 #${business.id}（历史版本）`
  }
  if (business.type === 'character') {
    const character = props.detail.characters.find(item => item.id === business.id)
    return character ? `角色：${character.name}` : `角色 #${business.id}（已删除）`
  }
  if (business.type === 'location') {
    return `场景 #${business.id}`
  }
  if (business.type === 'prop') {
    return propAsset.value ? `道具：${propAsset.value.title || business.id}` : `道具 #${business.id}（已删除）`
  }
  return storyboard.value ? `镜头 #${storyboard.value.sceneNo}` : `镜头 #${business.id}（不在当前剧本版本）`
}) // 关联说明：未保存到项目时为空

const errorMessage = computed(() => {
  if (storyboard.value) {
    return storyboard.value.videoStatus === AiDramaStatusEnum.FAIL ? storyboard.value.errorMessage : undefined
  }
  if (propAsset.value) {
    return propAsset.value.status === AiDramaStatusEnum.FAIL ? propAsset.value.errorMessage : undefined
  }
  return businessImage.value?.status === AiDramaStatusEnum.FAIL ? businessImage.value.errorMessage : undefined
}) // 失败原因：仅关联的任务为已失败时展示

/** 选用候选图片 */
function handleSelectImage(index: number) {
  if (props.busy || index === selectedIndex.value) {
    return
  }
  emit('select-image', index)
}
</script>

<template>
  <!-- 节点编辑：连线以输入 / 下游列表展示 -->
  <wd-popup
    :model-value="!!node"
    position="bottom"
    root-portal
    safe-area-inset-bottom
    custom-style="max-height: 88vh; box-sizing: border-box; border-radius: 32rpx 32rpx 0 0;"
    @close="emit('close')"
  >
    <view v-if="node" class="pb-24rpx pt-24rpx">
      <view class="mb-12rpx flex items-center justify-between px-24rpx">
        <view class="min-w-0 flex items-center gap-12rpx">
          <wd-tag type="primary" variant="plain">
            {{ DRAMA_CANVAS_LABELS[node.kind] }}
          </wd-tag>
          <text class="truncate text-32rpx text-[#222] font-semibold">{{ node.data.title || '未命名节点' }}</text>
        </view>
        <wd-icon name="close" size="36rpx" color="#999" @click="emit('close')" />
      </view>
      <view v-if="businessText" class="flex items-center gap-12rpx px-24rpx pb-12rpx text-24rpx text-[#666]">
        <text>{{ businessText }}</text>
        <dict-tag v-if="businessStatus" :type="DICT_TYPE.AI_DRAMA_STATUS" :value="businessStatus" />
      </view>

      <scroll-view scroll-y class="max-h-[58vh]">
        <!-- 字段 -->
        <wd-form :model="node.data">
          <wd-cell-group border>
            <wd-form-item title="名称" title-width="180rpx">
              <wd-input
                :model-value="node.data.title"
                :maxlength="60"
                placeholder="请输入名称"
                clearable
                @update:model-value="value => patch({ title: String(value ?? '') })"
              />
            </wd-form-item>
            <wd-form-item v-if="node.kind === 'image'" title="用途" title-width="180rpx" center>
              <wd-radio-group
                :model-value="node.data.purpose"
                type="button"
                :disabled="!!node.data.business"
                @update:model-value="value => patch({ purpose: value as DramaImagePurpose })"
              >
                <wd-radio v-for="item in DRAMA_IMAGE_PURPOSES" :key="item.value" :value="item.value">
                  {{ item.label }}
                </wd-radio>
              </wd-radio-group>
            </wd-form-item>
            <wd-form-item v-if="node.kind !== 'group'" :title="CONTENT_LABELS[node.kind]" title-width="180rpx">
              <wd-textarea
                :model-value="node.data.content"
                :maxlength="node.kind === 'script' ? 20000 : 4000"
                :placeholder="`请输入${CONTENT_LABELS[node.kind]}`"
                auto-height
                @update:model-value="value => patch({ content: String(value ?? '') })"
              />
            </wd-form-item>
            <wd-form-item v-if="PROMPT_LABELS[node.kind]" :title="PROMPT_LABELS[node.kind]" title-width="180rpx">
              <wd-textarea
                :model-value="node.data.prompt"
                :maxlength="4000"
                :placeholder="`请输入${PROMPT_LABELS[node.kind]}`"
                auto-height
                @update:model-value="value => patch({ prompt: String(value ?? '') })"
              />
            </wd-form-item>
            <view v-if="node.kind === 'audio'" class="px-32rpx pb-12rpx text-22rpx text-[#999] leading-34rpx">
              声音描述写入角色，生成镜头视频时加入提示词；语音合成只按音色标识，不支持按描述设计音色
            </view>
            <wd-form-item v-if="node.kind === 'image'" title="参考图" title-width="180rpx">
              <yd-upload-img
                :model-value="node.data.url"
                :max-size="10"
                @update:model-value="value => patch({ url: value || '' })"
              />
            </wd-form-item>
            <yd-form-picker
              v-if="modelOptions.length"
              :model-value="node.data.modelId"
              label="模型"
              label-width="180rpx"
              placeholder="请选择模型"
              :columns="modelColumns"
              clearable
              @update:model-value="value => patch({ modelId: value || undefined })"
            />
            <wd-form-item v-if="node.kind === 'audio'" title="音色标识" title-width="180rpx">
              <wd-input
                :model-value="node.data.voice"
                :maxlength="128"
                placeholder="服务商的音色标识，例如 longxiaochun"
                clearable
                @update:model-value="value => patch({ voice: String(value ?? '') })"
              />
            </wd-form-item>
            <template v-if="node.kind === 'video'">
              <yd-form-picker
                v-if="resolutions.length"
                :model-value="node.data.resolution"
                label="分辨率"
                label-width="180rpx"
                :columns="resolutions.map(item => ({ label: item, value: item }))"
                clearable
                @update:model-value="value => patch({ resolution: value || undefined })"
              />
              <wd-form-item title="镜头顺序" title-width="180rpx" center>
                <wd-input-number
                  :model-value="node.data.order ?? ''"
                  :min="1"
                  :max="999"
                  allow-null
                  @update:model-value="value => patch({ order: toFiniteNumber(value) })"
                />
              </wd-form-item>
            </template>
          </wd-cell-group>
        </wd-form>

        <!-- 分组：组内节点 -->
        <view v-if="node.kind === 'group'" class="px-24rpx pt-20rpx">
          <view class="mb-8rpx text-28rpx text-[#333] font-semibold">
            组内节点（{{ groupChildren.length }}）
          </view>
          <view v-for="item in groupChildren" :key="item.id" class="py-8rpx text-26rpx text-[#666]" @click="emit('open-node', item.id)">
            {{ DRAMA_CANVAS_LABELS[item.kind] }} · {{ item.data.title }}
          </view>
          <view class="text-22rpx text-[#999]">
            移除分组只解散分组，组内节点保留
          </view>
        </view>

        <!-- 输入：上游节点 -->
        <view v-if="node.kind !== 'group'" class="px-24rpx pt-24rpx">
          <view class="mb-8rpx flex items-center justify-between">
            <text class="text-28rpx text-[#333] font-semibold">输入（{{ inputs.length }}）</text>
            <text v-if="acceptsInput" class="text-26rpx text-[#1677ff]" @click="handleOpenInputs">+ 连接输入</text>
          </view>
          <view v-for="item in inputs" :key="item.edge.id" class="flex items-center justify-between py-8rpx text-26rpx">
            <text class="min-w-0 flex-1 truncate text-[#333]" @click="emit('open-node', item.node.id)">
              {{ DRAMA_CANVAS_LABELS[item.node.kind] }} · {{ item.node.data.title }}
            </text>
            <text class="ml-16rpx text-[#f5222d]" @click="emit('remove-edge', item.edge.id)">断开</text>
          </view>
          <view v-if="!inputs.length" class="text-24rpx text-[#999]">
            {{ acceptsInput ? '暂无输入节点' : '该种节点没有输入' }}
          </view>
        </view>

        <!-- 下游节点 -->
        <view v-if="node.kind !== 'group'" class="px-24rpx pt-24rpx">
          <view class="mb-8rpx flex items-center justify-between">
            <text class="text-28rpx text-[#333] font-semibold">下游（{{ outputs.length }}）</text>
            <text class="text-26rpx text-[#1677ff]" @click="handleOpenDownstream">+ 创建下游节点</text>
          </view>
          <view v-for="item in outputs" :key="item.edge.id" class="flex items-center justify-between py-8rpx text-26rpx">
            <text class="min-w-0 flex-1 truncate text-[#333]" @click="emit('open-node', item.node.id)">
              {{ DRAMA_CANVAS_LABELS[item.node.kind] }} · {{ item.node.data.title }}
            </text>
            <text class="ml-16rpx text-[#f5222d]" @click="emit('remove-edge', item.edge.id)">断开</text>
          </view>
          <view v-if="!outputs.length" class="text-24rpx text-[#999]">
            暂无下游节点
          </view>
        </view>

        <!-- 已有结果：图片、候选图、镜头视频、失败原因 -->
        <view v-if="imageUrl && node.kind === 'image'" class="px-24rpx pt-24rpx">
          <view class="mb-8rpx text-28rpx text-[#333] font-semibold">
            当前图片
          </view>
          <wd-img :src="imageUrl" width="100%" height="320rpx" radius="8rpx" mode="aspectFit" custom-class="bg-[#f5f5f5]" enable-preview />
        </view>
        <view v-if="candidates.length" class="px-24rpx pt-24rpx">
          <view class="mb-8rpx text-28rpx text-[#333] font-semibold">
            候选图（点选选用）
          </view>
          <view class="flex flex-wrap gap-12rpx">
            <view
              v-for="(url, index) in candidates"
              :key="url"
              class="h-140rpx w-140rpx overflow-hidden rounded-8rpx"
              :class="index === selectedIndex ? 'border-4rpx border-[#1677ff] border-solid' : ''"
              @click="handleSelectImage(index)"
            >
              <wd-img :src="url" width="100%" height="100%" mode="aspectFill" />
            </view>
          </view>
        </view>
        <view v-if="storyboard" class="px-24rpx pt-24rpx">
          <view class="mb-8rpx flex items-center justify-between">
            <text class="text-28rpx text-[#333] font-semibold">镜头 #{{ storyboard.sceneNo }}</text>
            <text class="text-26rpx text-[#1677ff]" @click="emit('open-shot', storyboard.id)">打开镜头</text>
          </view>
          <video
            v-if="storyboard.videoUrl"
            :key="storyboard.videoUrl"
            :src="storyboard.videoUrl"
            controls
            object-fit="contain"
            class="h-400rpx w-full rounded-8rpx bg-black"
          />
          <view v-else class="text-24rpx text-[#999]">
            还没有镜头视频
          </view>
        </view>
        <view v-if="errorMessage" class="break-all px-24rpx pt-16rpx text-24rpx text-[#f5222d]">
          失败原因：{{ errorMessage }}
        </view>
      </scroll-view>

      <!-- 执行 -->
      <view class="px-24rpx pt-20rpx">
        <template v-if="node.kind === 'previs'">
          <wd-button type="primary" block @click="emit('open-director')">
            打开 3D 导演
          </wd-button>
        </template>
        <template v-else-if="node.kind !== 'text' && node.kind !== 'group'">
          <view class="mb-12rpx text-22rpx text-[#999]">
            「保存到项目」写回{{ BUSINESS_LABELS[node.kind] }}，不发起生成；画布在顶部保存
          </view>
          <view class="flex gap-16rpx">
            <wd-button v-if="node.kind === 'script'" class="flex-1" variant="plain" :disabled="busy" @click="emit('plan')">
              拆分分镜
            </wd-button>
            <wd-button class="flex-1" variant="plain" :disabled="busy" @click="emit('sync')">
              保存到项目
            </wd-button>
            <wd-button v-if="node.data.purpose !== 'frame'" class="flex-1" type="primary" :loading="busy" @click="emit('generate')">
              {{ generateLabel }}
            </wd-button>
          </view>
        </template>
        <view class="mt-16rpx flex gap-16rpx">
          <wd-button class="flex-1" size="small" variant="plain" @click="emit('clone')">
            复制
          </wd-button>
          <wd-button class="flex-1" size="small" variant="plain" type="danger" @click="emit('remove')">
            {{ node.kind === 'group' ? '解散分组' : '移除' }}
          </wd-button>
        </view>
      </view>
    </view>
  </wd-popup>

  <!-- 选择输入节点、下游节点种类 -->
  <!-- 节点编辑弹窗挂在根节点上：选择面板同样挂到根节点，并置于其上 -->
  <wd-action-sheet
    v-model="inputVisible"
    title="连接输入节点"
    :actions="inputActions"
    root-portal
    :z-index="SHEET_Z_INDEX"
    @select="handleInputSelect"
  />
  <wd-action-sheet
    v-model="downstreamVisible"
    title="创建下游节点"
    :actions="downstreamActions"
    root-portal
    :z-index="SHEET_Z_INDEX"
    @select="handleDownstreamSelect"
  />
</template>
