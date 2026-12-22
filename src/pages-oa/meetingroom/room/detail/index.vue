<!-- 会议室详情页 -->
<script lang="ts" setup>
import type { OaMeetingRoomRespVO } from '@/api/oa/meetingroom/room'
import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { deleteMeetingRoom, getMeetingRoom } from '@/api/oa/meetingroom/room'
import { useAccess } from '@/hooks/useAccess'
import { getDictLabel } from '@/hooks/useDict'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'
import { getFileNameFromUrl, openAttachment } from '@/utils/download'
import { parseId } from '@/utils/id'

const props = defineProps<{
  id?: string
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
const detailData = ref<OaMeetingRoomRespVO>()
const deleting = ref(false) // 删除状态
const equipmentText = computed(() => // 设备名称拼接
  detailData.value?.equipments?.map(value => getDictLabel(DICT_TYPE.OA_MEETING_ROOM_EQUIPMENT, value)).join('、'))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载会议室详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getMeetingRoom(id)
  } finally {
    toast.close()
  }
}

/** 编辑会议室 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-oa/meetingroom/room/form/index?id=${id}`,
  })
}

/** 查看会议室预定排期 */
function handleSchedule() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-oa/meetingroom/room/schedule/index?roomId=${id}&roomName=${encodeURIComponent(detailData.value?.name || '')}`,
  })
}

/** 删除会议室 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该会议室吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteMeetingRoom(id)
    toast.success('删除成功')
    uni.$emit('oa:meeting-room:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:meeting-room:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:meeting-room:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="会议室详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <!-- 会议室图片 -->
      <view v-if="detailData?.picUrl" class="mb-20rpx rounded-12rpx bg-white p-24rpx">
        <wd-img :src="detailData.picUrl" width="100%" height="320rpx" radius="12rpx" mode="aspectFit" />
      </view>

      <wd-cell-group border>
        <wd-cell title="会议室名称" :value="detailData?.name" />
        <wd-cell title="位置" :value="detailData?.location" />
        <wd-cell title="类型">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_MEETING_ROOM_TYPE" :value="detailData.type" />
        </wd-cell>
        <wd-cell title="负责人" :value="detailData?.managerName" />
        <wd-cell title="负责人电话" :value="detailData?.managerPhone" />
        <wd-cell title="可用状态">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_MEETING_ROOM_STATUS" :value="detailData.status" />
        </wd-cell>
        <wd-cell title="座位数" :value="detailData?.seatCount != null ? `${detailData.seatCount} 座` : ''" />
        <wd-cell title="设备" :value="equipmentText" />
        <wd-cell title="允许预定" :value="detailData?.allowBooking ? '是' : '否'" />
        <wd-cell title="预定需审批" :value="detailData?.needApproval ? '是' : '否'" />
        <wd-cell title="可用范围">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_MEETING_ROOM_BOOKING_SCOPE" :value="detailData.bookingScope" />
        </wd-cell>
        <wd-cell title="显示顺序" :value="detailData?.sort" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <!-- 附件 -->
      <view v-if="detailData?.fileUrls?.length" class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-16rpx text-28rpx text-[#333] font-semibold">
          附件（{{ detailData.fileUrls.length }}）
        </view>
        <view
          v-for="(url, index) in detailData.fileUrls"
          :key="index"
          class="mb-12rpx flex items-center gap-12rpx text-26rpx text-[#1677ff]"
          @click="openAttachment(url)"
        >
          <wd-icon name="link" size="26rpx" />
          <text class="line-clamp-1">{{ getFileNameFromUrl(url) || '附件' }}</text>
        </view>
      </view>
    </view>

    <!-- 底部操作按钮 -->
    <view class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="hasAccessByCodes(['oa:meeting-room-booking:query'])"
          class="flex-1" variant="plain" @click="handleSchedule"
        >
          预定信息
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:meeting-room:update'])"
          class="flex-1" type="warning" @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="hasAccessByCodes(['oa:meeting-room:delete'])"
          class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
