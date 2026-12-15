<!-- 视频详情页 -->
<script lang="ts" setup>
import type { AiVideoRespVO } from '@/api/ai1/video'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { getVideo, updateVideo } from '@/api/ai1/video'
import { useAccess } from '@/hooks/useAccess'
import { navigateBackPlus } from '@/utils'
import { AiVideoStatusEnum } from '@/utils/constants'
import { parseId } from '@/utils/id'

import VideoDetail from '../../components/video-detail.vue'

const props = defineProps<{
  id?: number | any
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const toast = useToast()
const dialog = useDialog()
const detailData = ref<AiVideoRespVO | null>()
const updating = ref(false) // 公开状态修改中

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/video/manager/index')
}

/** 加载视频详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) return
  try {
    toast.loading('加载中...')
    detailData.value = await getVideo(id)
  } finally {
    toast.close()
  }
}

/** 公开 / 不公开：已公开的作品不论当前状态都可撤回，未公开的作品需生成成功才能公开 */
async function handlePublicStatus() {
  if (!detailData.value) {
    return
  }
  const publicStatus = !detailData.value.publicStatus
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确认要将该视频设为【${publicStatus ? '公开' : '不公开'}】吗？`,
    })
  } catch {
    return
  }
  updating.value = true
  try {
    await updateVideo({ id: detailData.value.id, publicStatus })
    detailData.value.publicStatus = publicStatus
    toast.success('更新成功')
    uni.$emit('ai1:video:reload')
  } finally {
    updating.value = false
  }
}

/** 初始化 */
onMounted(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 顶部导航栏 -->
    <wd-navbar
      title="视频详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容：管理员视角 -->
    <view v-if="detailData" class="pb-160rpx">
      <VideoDetail :video="detailData" admin />
      <wd-cell-group border>
        <wd-cell title="是否公开" :value="detailData.publicStatus ? '已公开' : '未公开'" />
      </wd-cell-group>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="detailData && hasAccessByCodes(['ai1:video:update'])" class="yd-detail-footer">
      <wd-button
        :type="detailData.publicStatus ? 'warning' : 'success'"
        block
        :disabled="!detailData.publicStatus && detailData.status !== AiVideoStatusEnum.SUCCESS"
        :loading="updating"
        @click="handlePublicStatus"
      >
        {{ detailData.publicStatus ? '不公开' : '公开' }}
      </wd-button>
    </view>
  </view>
</template>
