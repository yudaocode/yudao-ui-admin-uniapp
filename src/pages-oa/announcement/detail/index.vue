<!-- 公告详情页 -->
<script lang="ts" setup>
import type { OaAnnouncementRespVO } from '@/api/oa/announcement'
import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import {
  deleteAnnouncement,
  deleteReceivedAnnouncement,
  forwardAnnouncement,
  getAnnouncement,
  updateAnnouncementReadStatus,
} from '@/api/oa/announcement'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { isHtmlContent, sanitizeRichText } from '@/utils/format'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
  scene?: string // 打开场景：received 表示接收人视角
}>()

definePage({
  style: {
    navigationBarTitleText: '',
    navigationStyle: 'custom',
  },
})

const { hasAccessByCodes } = useAccess()
const dialog = useDialog()
const toast = useToast()
const detailData = ref<OaAnnouncementRespVO>()
const deleting = ref(false) // 删除状态
const forwarding = ref(false) // 转发状态
const isReceived = computed(() => props.scene === 'received') // 接收人视角

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载公告详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    const data = await getAnnouncement(id)
    detailData.value = data
    // 接收人阅读未读公告时，同步阅读状态
    if (isReceived.value && !data.readStatus) {
      await updateAnnouncementReadStatus(id)
      data.readStatus = true
      uni.$emit('oa:announcement:reload')
    }
  } finally {
    toast.close()
  }
}

/** 编辑公告 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-oa/announcement/form/index?id=${id}`,
  })
}

/** 删除公告 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: isReceived.value ? '确定要删除该公告的接收记录吗？' : '确定要删除该公告吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 接收视角仅移除自己的接收关系，不影响公告和其他接收人
    if (isReceived.value) {
      await deleteReceivedAnnouncement(id)
    } else {
      await deleteAnnouncement(id)
    }
    toast.success('删除成功')
    uni.$emit('oa:announcement:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 转发公告给直属下属 */
async function handleForward() {
  const id = parseId(props.id)
  if (!id || detailData.value?.forwarded) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定将该公告转发给自己的下属吗？',
    })
  } catch {
    return
  }
  forwarding.value = true
  try {
    const count = await forwardAnnouncement(id)
    if (count > 0) {
      toast.success(`已转发给 ${count} 位下属`)
      if (detailData.value) {
        detailData.value.forwarded = true
      }
    } else {
      toast.info('暂无可转发的下属')
    }
  } finally {
    forwarding.value = false
  }
}

/** 复制相关链接 */
function handleCopyUrl() {
  if (!detailData.value?.url) {
    return
  }
  uni.setClipboardData({ data: detailData.value.url })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:announcement:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:announcement:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="公告详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="公告标题" :value="detailData?.title" />
        <wd-cell title="发布人" :value="detailData?.publisherUserName" />
        <wd-cell title="发布时间" :value="formatDateTime(detailData?.createTime)" />
        <wd-cell title="所属部门" :value="detailData?.publisherDeptName" />
        <wd-cell title="公告类型">
          <dict-tag :type="DICT_TYPE.OA_ANNOUNCEMENT_TYPE" :value="detailData?.type" />
        </wd-cell>
        <wd-cell title="优先级">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_PRIORITY" :value="detailData.priority" />
        </wd-cell>
        <wd-cell v-if="detailData?.top" title="置顶" value="是" />
      </wd-cell-group>

      <!-- 公告内容：富文本消毒后渲染；纯文本（移动端自产）用 pre-wrap 保留换行 -->
      <view class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <rich-text
          v-if="detailData?.content && isHtmlContent(detailData.content)"
          :nodes="sanitizeRichText(detailData.content)"
        />
        <view
          v-else-if="detailData?.content"
          class="whitespace-pre-wrap text-28rpx text-[#333]"
        >
          {{ detailData.content }}
        </view>
        <view v-else class="text-28rpx text-[#999]">
          暂无内容
        </view>
      </view>

      <!-- 相关链接 -->
      <view v-if="detailData?.url" class="mt-20rpx rounded-12rpx bg-white p-24rpx" @click="handleCopyUrl">
        <view class="mb-8rpx text-26rpx text-[#999]">
          相关链接（点击复制）
        </view>
        <view class="break-all text-28rpx text-[#1677ff]">
          {{ detailData.url }}
        </view>
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view v-if="!isReceived" class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['oa:announcement:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:announcement:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
      <view v-else class="yd-detail-footer-actions">
        <wd-button
          v-if="!detailData?.forwarded"
          class="flex-1" type="primary" :loading="forwarding" @click="handleForward"
        >
          转发给下属
        </wd-button>
        <wd-button
          v-if="detailData?.readStatus"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
