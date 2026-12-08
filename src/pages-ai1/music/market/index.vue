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
      @detail="openDetail"
    />

    <!-- 播放器 -->
    <MusicPlayer ref="playerRef" @change="playerState = $event" />

    <!-- 详情 -->
    <MusicDetailPopup ref="detailRef" @play="handleDetailPlay" />
  </view>
</template>

<script lang="ts" setup>
import type { AiMusicRespVO } from '@/api/ai1/music'
import { onMounted, ref } from 'vue'
import { navigateBackPlus } from '@/utils'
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

const playerRef = ref<InstanceType<typeof MusicPlayer>>() // 播放器引用
const detailRef = ref<InstanceType<typeof MusicDetailPopup>>() // 详情弹窗引用
const playerState = ref<{ id?: number, playing: boolean }>({ playing: false }) // 播放器状态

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

/** 详情 */
function openDetail(item: AiMusicRespVO) {
  detailRef.value?.open(item.id)
}

/** 初始化：?id= 打开对应作品详情（私有或不存在时由后端提示，不打开） */
onMounted(() => {
  if (props.id) {
    detailRef.value?.open(Number(props.id))
  }
})
</script>
