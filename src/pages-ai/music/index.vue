<!-- 音乐生成页 -->
<script lang="ts" setup>
import type { AiMusicRespVO } from '@/api/ai/music'

import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { concatMusic, deleteMusicMy } from '@/api/ai/music'
import { getMusicTitle } from '@/pages-ai/utils'
import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

import MusicCreatePanel from './modules/music-create-panel.vue'
import MusicDetailPopup from './components/music-detail-popup.vue'
import MusicEditPopup from './modules/music-edit-popup.vue'
import MusicList from './components/music-list.vue'
import MusicPlayer from './components/music-player.vue'

const props = defineProps<{
  id?: number | any // 深链打开的作品编号
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const toast = useToast()
const dialog = useDialog()
const tabIndex = ref(0) // 当前 Tab：0 创作、1 我的作品
const createPanelRef = ref<InstanceType<typeof MusicCreatePanel>>()
const listRef = ref<InstanceType<typeof MusicList>>()
const playerRef = ref<InstanceType<typeof MusicPlayer>>()
const detailRef = ref<InstanceType<typeof MusicDetailPopup>>()
const editRef = ref<InstanceType<typeof MusicEditPopup>>()
const playerState = ref<{ id?: number, playing: boolean }>({ playing: false })

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 音乐市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai/music/market/index' })
}

/** 刷新作品列表 */
function reloadList() {
  listRef.value?.reload()
}

/** 提交成功：切到我的作品，列表重新挂载后从第一页加载 */
function handleSubmitted() {
  tabIndex.value = 1
}

/** 播放 */
function handlePlay(item: AiMusicRespVO, list: AiMusicRespVO[]) {
  playerRef.value?.play(item, list)
}

/** 详情内播放 */
function handleDetailPlay(item: AiMusicRespVO) {
  playerRef.value?.play(item, [item])
}

/** 查看音乐详情 */
function handleDetail(item: AiMusicRespVO) {
  detailRef.value?.open(item.id)
}

/** 续写：带入创作面板 */
function handleExtend(item: AiMusicRespVO) {
  createPanelRef.value?.setExtendSource(item)
  tabIndex.value = 0
}

/** 合并为完整歌曲 */
async function handleConcat(item: AiMusicRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认将续写作品《${getMusicTitle(item.title)}》与原曲合并为完整歌曲？合并需中转支持 /suno/submit/concat 扩展路径（官方 SunoAPI 插件不支持）。`,
    })
  } catch {
    return
  }
  await concatMusic(item.id)
  toast.success('合并任务已提交')
  reloadList()
}

/** 编辑名称与封面 */
function openEdit(item: AiMusicRespVO) {
  editRef.value?.open(item)
}

/** 删除 */
async function handleDelete(item: AiMusicRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认删除作品《${getMusicTitle(item.title)}》？删除后不可恢复。`,
    })
  } catch {
    return
  }
  await deleteMusicMy(item.id)
  toast.success('删除成功')
  if (playerState.value.id === item.id) {
    playerRef.value?.close()
  }
  reloadList()
}

/** 初始化：?id= 深链打开详情 */
onMounted(() => {
  const id = parseId(props.id)
  if (id) {
    detailRef.value?.open(id)
  }
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="AI 音乐生成" placeholder safe-area-inset-top fixed>
      <template #left>
        <view class="flex items-center gap-26rpx pl-4rpx">
          <wd-icon name="arrow-left" size="38rpx" color="#333" @click="handleBack" />
          <text class="text-28rpx text-[#333]" @click="handleMarket">市场</text>
        </view>
      </template>
    </wd-navbar>

    <!-- Tab 切换 -->
    <view class="bg-white">
      <wd-tabs v-model="tabIndex" shrink>
        <wd-tab title="创作" />
        <wd-tab title="我的作品" />
      </wd-tabs>
    </view>

    <!-- 创作面板：切换 Tab 时保留表单内容 -->
    <scroll-view v-show="tabIndex === 0" scroll-y class="min-h-0 flex-1">
      <MusicCreatePanel ref="createPanelRef" @submitted="handleSubmitted" />
    </scroll-view>

    <!-- 我的作品 -->
    <MusicList
      v-if="tabIndex === 1"
      ref="listRef"
      :current-id="playerState.id"
      :playing="playerState.playing"
      @play="handlePlay"
      @detail="handleDetail"
      @extend="handleExtend"
      @concat="handleConcat"
      @edit="openEdit"
      @delete="handleDelete"
    />

    <!-- 播放器 -->
    <MusicPlayer ref="playerRef" @change="playerState = $event" />

    <!-- 详情、编辑 -->
    <MusicDetailPopup ref="detailRef" @play="handleDetailPlay" />
    <MusicEditPopup ref="editRef" @success="reloadList" />
  </view>
</template>
