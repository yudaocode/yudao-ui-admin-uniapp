<!-- 视频生成页 -->
<script lang="ts" setup>
import type { AiVideoRespVO } from '@/api/ai/video'

import { onUnload } from '@dcloudio/uni-app'
import { onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteVideoMy, getVideoDetail } from '@/api/ai/video'
import { navigateBackPlus } from '@/utils'
import { parseId } from '@/utils/id'

import VideoCreatePanel from './modules/video-create-panel.vue'
import VideoDetailPopup from './components/video-detail-popup.vue'
import VideoList from './components/video-list.vue'

const props = defineProps<{
  id?: number | any // 深链打开的作品编号
  sameId?: number | any // 视频市场「做同款」带入的作品编号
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
const submitting = ref(false)
const createPanelRef = ref<InstanceType<typeof VideoCreatePanel>>()
const listRef = ref<InstanceType<typeof VideoList>>()
const detailRef = ref<InstanceType<typeof VideoDetailPopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 视频市场 */
function handleMarket() {
  uni.navigateTo({ url: '/pages-ai/video/market/index' })
}

/** 提交：成功后切到我的作品，列表重新挂载后从第一页加载 */
async function handleSubmit() {
  if (!createPanelRef.value || submitting.value) {
    return
  }
  submitting.value = true
  try {
    if (await createPanelRef.value.submit()) {
      toast.success('任务已提交，生成完成后会出现在我的作品中')
      tabIndex.value = 1
    }
  } finally {
    submitting.value = false
  }
}

/** 查看视频详情 */
function handleDetail(item: AiVideoRespVO) {
  detailRef.value?.open(item.id)
}

/** 做同款：带回创作面板 */
async function handleSame(item: AiVideoRespVO) {
  tabIndex.value = 0
  if (await createPanelRef.value?.applySame(item)) {
    toast.success('已带入类型、模型与参数，请上传素材后生成')
  }
}

/** 视频市场「做同款」：查询详情后带入创作面板（不带输入文件） */
async function applyMarketSame(id: number) {
  await handleSame(await getVideoDetail(id))
}

/** 删除 */
async function handleDelete(item: AiVideoRespVO) {
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认删除该作品？删除后不可恢复。',
    })
  } catch {
    return
  }
  await deleteVideoMy(item.id)
  toast.success('删除成功')
  listRef.value?.reload()
}

/** 初始化：?id= 深链打开详情；?sameId= 由视频市场带入同款 */
onMounted(() => {
  uni.$on('ai1:video:same', applyMarketSame)
  const id = parseId(props.id)
  if (id) {
    detailRef.value?.open(id)
  }
  const sameId = parseId(props.sameId)
  if (sameId) {
    applyMarketSame(sameId)
  }
})

/** 卸载 */
onUnload(() => {
  uni.$off('ai1:video:same', applyMarketSame)
})
</script>

<template>
  <view class="yd-page-container yd-page-container-paging">
    <!-- 导航栏 -->
    <wd-navbar title="AI 视频生成" placeholder safe-area-inset-top fixed>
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

    <!-- 创作：切换 Tab 时保留表单内容；参数区单独滚动，生成按钮在下方独占一行 -->
    <view v-show="tabIndex === 0" class="min-h-0 flex flex-1 flex-col">
      <scroll-view scroll-y class="min-h-0 flex-1">
        <VideoCreatePanel ref="createPanelRef" />
      </scroll-view>

      <!-- 底部生成按钮 -->
      <view class="shrink-0 bg-white px-24rpx pb-[calc(16rpx+env(safe-area-inset-bottom))] pt-16rpx">
        <wd-button block type="primary" :loading="submitting" @click="handleSubmit">
          {{ submitting ? '提交中...' : '开始生成' }}
        </wd-button>
      </view>
    </view>

    <!-- 我的作品：公开作品在独立的「视频市场」 -->
    <VideoList
      v-if="tabIndex === 1"
      ref="listRef"
      class="min-h-0 flex flex-1 flex-col"
      @detail="handleDetail"
      @same="handleSame"
      @delete="handleDelete"
    />

    <!-- 详情 -->
    <VideoDetailPopup ref="detailRef" @same="handleSame" />
  </view>
</template>
