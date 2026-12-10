<!-- PPT 详情页 -->
<script lang="ts" setup>
import type { AiPptRespVO } from '@/api/ai1/ppt'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { onMounted, ref } from 'vue'

import { deletePpt, exportPpt, getPpt } from '@/api/ai1/ppt'
import { useAccess } from '@/hooks/useAccess'
import { formatPptLanguage } from '@/pages-ai1/utils/format'
import { delay, navigateBackPlus } from '@/utils'
import { AI_PPT_EXPORT_ACTIONS, AiPptModeEnum, AiPptSourceEnum, AiPptStatusEnum, DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import PptOutlinePopup from '../../components/ppt-outline-popup.vue'
import PptPreviewPopup from '../../components/ppt-preview-popup.vue'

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
const detailData = ref<AiPptRespVO>()
const deleting = ref(false)
const exportVisible = ref(false)
const previewRef = ref<InstanceType<typeof PptPreviewPopup>>()
const outlineRef = ref<InstanceType<typeof PptOutlinePopup>>()

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-ai1/ppt/manager/index')
}

/** 加载 PPT 详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getPpt(Number(props.id))
  } finally {
    toast.close()
  }
}

/** 导出：文件名取标题 */
async function handleExport({ item }: { item: { value: string } }) {
  if (!detailData.value) {
    return
  }
  toast.loading('导出中...')
  try {
    await exportPpt(detailData.value.id, item.value, `${detailData.value.title}.${item.value}`)
    toast.close()
  } catch {
    // 导出走文件下载，不经过统一请求层，需要页面提示失败
    toast.error('导出失败')
  }
}

/** 删除 PPT 记录 */
async function handleDelete() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定删除该 PPT 吗？只删除记录，图片文件不随之删除。',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deletePpt(Number(props.id))
    toast.success('删除成功')
    uni.$emit('ai1:ppt:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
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
      title="PPT 详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="编号" :value="detailData?.id ?? '-'" />
        <wd-cell title="用户" :value="detailData?.userNickname || '-'" />
        <wd-cell title="标题" :value="detailData?.title || '-'" />
        <wd-cell title="状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.AI_PPT_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="页数" :value="detailData ? `${detailData.finishCount} / ${detailData.slideCount}` : '-'" />
        <wd-cell title="格式" :value="detailData ? (detailData.mode === AiPptModeEnum.SLIDES ? '演示用幻灯片' : '详细演示文稿') : '-'" />
        <wd-cell title="语言" :value="detailData ? formatPptLanguage(detailData.language) : '-'" />
        <wd-cell title="请求页数" :value="detailData?.pageCount ?? '-'" />
        <wd-cell title="素材来源" :value="detailData ? (detailData.source === AiPptSourceEnum.UPLOAD ? '上传材料' : '粘贴大纲') : '-'" />
        <wd-cell title="风格与设计要求" layout="vertical" value-align="left">
          <text>{{ detailData?.prompt || '-' }}</text>
        </wd-cell>
        <wd-cell title="封面">
          <wd-img v-if="detailData?.coverUrl" :src="detailData.coverUrl" width="240rpx" height="135rpx" radius="8rpx" mode="aspectFill" enable-preview />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell v-if="detailData?.status === AiPptStatusEnum.FAIL" title="失败原因" layout="vertical" value-align="left">
          <text class="text-[#f5222d]">{{ detailData.errorMessage || '-' }}</text>
        </wd-cell>
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
        <wd-cell title="完成时间" :value="formatDateTime(detailData?.finishTime) || '-'" />
      </wd-cell-group>

      <!-- 预览、大纲、导出 -->
      <view v-if="detailData" class="flex flex-wrap gap-16rpx p-24rpx">
        <wd-button size="small" type="primary" @click="previewRef?.open(detailData.id)">
          预览
        </wd-button>
        <wd-button size="small" variant="plain" @click="outlineRef?.open(detailData.id)">
          查看大纲
        </wd-button>
        <wd-button
          v-if="detailData.status === AiPptStatusEnum.SUCCESS && hasAccessByCodes(['ai1:ppt:query'])"
          size="small"
          variant="plain"
          @click="exportVisible = true"
        >
          导出
        </wd-button>
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view v-if="hasAccessByCodes(['ai1:ppt:delete'])" class="yd-detail-footer">
      <wd-button
        type="danger"
        block
        :loading="deleting"
        :disabled="detailData?.status === AiPptStatusEnum.IN_PROGRESS"
        @click="handleDelete"
      >
        删除
      </wd-button>
    </view>

    <!-- 预览、大纲：只读 -->
    <PptPreviewPopup ref="previewRef" readonly />
    <PptOutlinePopup ref="outlineRef" readonly />

    <!-- 导出格式 -->
    <wd-action-sheet
      v-model="exportVisible"
      :actions="AI_PPT_EXPORT_ACTIONS"
      root-portal
      :z-index="30"
      @select="handleExport"
    />
  </view>
</template>
