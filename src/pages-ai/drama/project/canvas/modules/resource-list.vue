<script lang="ts" setup>
import type { DramaResource, DramaResourceLink } from '../canvas'
import type { AiDramaProjectDetailRespVO } from '@/api/ai/drama/project'

import { computed, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { updateDramaStoryboard } from '@/api/ai/drama/storyboard'
import { DICT_TYPE, isAiDramaRunning } from '@/utils/constants'

import { bindDramaResource, buildDramaResourceGraph, DRAMA_RESOURCE_LABELS } from '../canvas'

const props = defineProps<{
  detail: AiDramaProjectDetailRespVO // 项目详情
}>()

const emit = defineEmits<{
  refresh: [] // 引用已保存，需要刷新详情
}>()

const VIEW_OPTIONS = ['按镜头', '按资源']

const toast = useToast()
const dialog = useDialog()
const view = ref(VIEW_OPTIONS[0])
const pickerVisible = ref(false) // 引用选择
const pickerTitle = ref('')
const pickerActions = ref<{ name: string, value: string }[]>([])
let pickerFixed: { id: string, as: 'source' | 'target' } | undefined // 选择时固定的一端

const graph = computed(() => buildDramaResourceGraph(props.detail))
const shots = computed(() => graph.value.resources.filter(item => item.kind === 'shot'))
const assets = computed(() => graph.value.resources.filter(item => item.kind !== 'shot'))

/** 按编号查找资源 */
function findResource(id: string) {
  return graph.value.resources.find(item => item.id === id)
}

/** 获取资源作为来源或目标的引用 */
function linksOf(id: string, side: 'source' | 'target') {
  return graph.value.links.filter(link => link[side] === id)
}

/** 镜头添加引用：未引用的资源 */
function openShotPicker(shot: DramaResource) {
  const linked = new Set(linksOf(shot.id, 'target').map(link => link.source))
  pickerActions.value = assets.value
    .filter(item => !linked.has(item.id))
    .map(item => ({ name: `${DRAMA_RESOURCE_LABELS[item.kind]} · ${item.title} · ${item.subtitle}`, value: item.id }))
  if (!pickerActions.value.length) {
    toast.warning('没有可以引用的资源')
    return
  }
  pickerFixed = { id: shot.id, as: 'target' }
  pickerTitle.value = `${shot.title} 引用资源`
  pickerVisible.value = true
}

/** 资源引用到镜头：未引用该资源的镜头 */
function openAssetPicker(asset: DramaResource) {
  const linked = new Set(linksOf(asset.id, 'source').map(link => link.target))
  pickerActions.value = shots.value
    .filter(item => !linked.has(item.id))
    .map(item => ({ name: item.title, value: item.id }))
  if (!pickerActions.value.length) {
    toast.warning('所有镜头都已引用该资源')
    return
  }
  pickerFixed = { id: asset.id, as: 'source' }
  pickerTitle.value = `${asset.title} 引用到镜头`
  pickerVisible.value = true
}

/** 保存选中资源的引用 */
function handlePick({ item }: { item: { value: string } }) {
  if (!pickerFixed) {
    return
  }
  const [source, target] = pickerFixed.as === 'source' ? [pickerFixed.id, item.value] : [item.value, pickerFixed.id]
  saveReference(source, target, false)
}

/** 保存镜头引用：连接或断开 */
async function saveReference(sourceId: string, targetId: string, remove: boolean) {
  const resource = findResource(sourceId)
  const storyboard = findResource(targetId)?.storyboard
  if (!resource || !storyboard) {
    return
  }
  if (isAiDramaRunning(storyboard.videoStatus)) {
    toast.warning('镜头视频生成中，不能修改引用')
    return
  }
  await updateDramaStoryboard(bindDramaResource(props.detail, storyboard, resource, remove))
  toast.success(remove ? '已断开引用' : '已保存引用')
  emit('refresh')
}

/** 断开资源引用 */
async function handleUnbind(link: DramaResourceLink) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认断开「${findResource(link.source)?.title}」与「${findResource(link.target)?.title}」的引用？`,
    })
  } catch {
    return
  }
  await saveReference(link.source, link.target, true)
}
</script>

<template>
  <!-- 资源关系：连线以按镜头 / 按资源的引用列表展示，连接、断开直接保存到分镜 -->
  <view>
    <view class="flex items-center justify-between bg-white px-24rpx py-16rpx">
      <text class="text-24rpx text-[#666]">资源 {{ assets.length }} · 镜头 {{ shots.length }} · 引用 {{ graph.links.length }}</text>
      <wd-segmented v-model:value="view" :options="VIEW_OPTIONS" size="small" />
    </view>

    <view v-if="!shots.length && !assets.length" class="py-80rpx text-center text-26rpx text-[#999]">
      项目还没有角色、场景、道具或镜头
    </view>

    <!-- 按镜头：镜头引用的资源 -->
    <template v-if="view === VIEW_OPTIONS[0]">
      <view v-for="shot in shots" :key="shot.id" class="mx-24rpx mt-16rpx rounded-16rpx bg-white p-24rpx">
        <view class="flex gap-16rpx">
          <view v-if="shot.imageUrl" class="h-96rpx w-96rpx shrink-0">
            <wd-img :src="shot.imageUrl" width="96rpx" height="96rpx" radius="8rpx" mode="aspectFill" />
          </view>
          <view class="min-w-0 flex-1">
            <view class="flex items-center gap-12rpx">
              <text class="truncate text-28rpx text-[#333] font-semibold">{{ shot.title }}</text>
              <dict-tag v-if="shot.storyboard?.videoStatus" :type="DICT_TYPE.AI_DRAMA_STATUS" :value="shot.storyboard.videoStatus" />
            </view>
            <view class="line-clamp-2 mt-4rpx text-24rpx text-[#999]">
              {{ shot.subtitle || '无画面描述' }}
            </view>
          </view>
        </view>
        <view class="mt-16rpx">
          <view v-for="link in linksOf(shot.id, 'target')" :key="link.id" class="flex items-center justify-between py-6rpx text-26rpx">
            <text class="min-w-0 flex-1 truncate text-[#333]">
              <text class="text-[#1677ff]">{{ link.label }}</text> · {{ findResource(link.source)?.title }} · {{ findResource(link.source)?.subtitle }}
            </text>
            <text class="ml-16rpx text-[#f5222d]" @click="handleUnbind(link)">断开</text>
          </view>
          <view v-if="!linksOf(shot.id, 'target').length" class="text-24rpx text-[#999]">
            暂无引用
          </view>
        </view>
        <view class="mt-12rpx text-26rpx text-[#1677ff]" @click="openShotPicker(shot)">
          + 添加引用
        </view>
      </view>
    </template>

    <!-- 按资源：引用该资源的镜头 -->
    <template v-else>
      <view v-for="asset in assets" :key="asset.id" class="mx-24rpx mt-16rpx rounded-16rpx bg-white p-24rpx">
        <view class="flex gap-16rpx">
          <view v-if="asset.imageUrl" class="h-96rpx w-96rpx shrink-0">
            <wd-img :src="asset.imageUrl" width="96rpx" height="96rpx" radius="8rpx" mode="aspectFill" />
          </view>
          <view class="min-w-0 flex-1">
            <view class="text-22rpx text-[#999]">
              {{ DRAMA_RESOURCE_LABELS[asset.kind] }}
            </view>
            <view class="truncate text-28rpx text-[#333] font-semibold">
              {{ asset.title }}
            </view>
            <view class="truncate text-24rpx text-[#999]">
              {{ asset.subtitle }}
            </view>
          </view>
        </view>
        <view class="mt-16rpx">
          <view v-for="link in linksOf(asset.id, 'source')" :key="link.id" class="flex items-center justify-between py-6rpx text-26rpx">
            <text class="min-w-0 flex-1 truncate text-[#333]">
              <text class="text-[#1677ff]">{{ link.label }}</text> → {{ findResource(link.target)?.title }}
            </text>
            <text class="ml-16rpx text-[#f5222d]" @click="handleUnbind(link)">断开</text>
          </view>
          <view v-if="!linksOf(asset.id, 'source').length" class="text-24rpx text-[#999]">
            未被镜头引用
          </view>
        </view>
        <view v-if="shots.length" class="mt-12rpx text-26rpx text-[#1677ff]" @click="openAssetPicker(asset)">
          + 引用到镜头
        </view>
      </view>
    </template>

    <wd-action-sheet v-model="pickerVisible" :title="pickerTitle" :actions="pickerActions" @select="handlePick" />
  </view>
</template>
