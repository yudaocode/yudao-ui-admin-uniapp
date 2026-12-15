<!-- 音乐市场页 -->
<script lang="ts" setup>
import type { AiMusicRespVO } from '@/api/ai1/music'

import { onMounted, ref } from 'vue'

import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

import MusicDetailPopup from '../components/music-detail-popup.vue'
import MusicList from '../components/music-list.vue'
import MusicPlayer from '../components/music-player.vue'

const props = defineProps<{
  id?: number | any // 分享链接打开的作品编号
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const playerRef = ref<InstanceType<typeof MusicPlayer>>()
const detailRef = ref<InstanceType<typeof MusicDetailPopup>>()
const playerState = ref<{ id?: number, playing: boolean }>({ playing: false })

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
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

/** 初始化：?id= 打开对应作品详情（私有或不存在时由后端提示，不打开） */
onMounted(() => {
  const id = parseId(props.id)
  if (id) {
    detailRef.value?.open(id)
  }
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="音乐市场"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 公开作品列表：名称搜索 -->
    <MusicList
      square
      :current-id="playerState.id"
      :playing="playerState.playing"
      @play="handlePlay"
      @detail="handleDetail"
    />

    <!-- 播放器 -->
    <MusicPlayer ref="playerRef" @change="playerState = $event" />

    <!-- 详情 -->
    <MusicDetailPopup ref="detailRef" @play="handleDetailPlay" />
  </view>
</template>
