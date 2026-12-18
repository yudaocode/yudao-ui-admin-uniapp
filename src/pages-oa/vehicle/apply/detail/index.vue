<!-- 用车申请详情页 -->
<script lang="ts" setup>
import type { OaVehicleApplyRespVO } from '@/api/oa/vehicle/apply'
import { onUnload } from '@dcloudio/uni-app'
import { computed, onMounted, ref } from 'vue'

import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'

import { cancelVehicleApply, deleteVehicleApply, getVehicleApply, submitVehicleApply } from '@/api/oa/vehicle/apply'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { BpmProcessInstanceStatus, DICT_TYPE, OA_VEHICLE_RETURN_STATUS } from '@/utils/constants'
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
const detailData = ref<OaVehicleApplyRespVO>()
const submitting = ref(false) // 提交审批状态
const deleting = ref(false) // 删除状态
const cancelling = ref(false) // 取消申请状态
const canReturn = computed(() => // 审批通过且待还车时，可发起还车
  detailData.value?.status === BpmProcessInstanceStatus.APPROVE
  && detailData.value?.returnStatus === OA_VEHICLE_RETURN_STATUS.PENDING_RETURN
  && hasAccessByCodes(['oa:vehicle-return:create']))
const showActions = computed(() =>
  detailData.value?.status === BpmProcessInstanceStatus.NOT_START
  || detailData.value?.status === BpmProcessInstanceStatus.RUNNING
  || canReturn.value)

/** 返回上一页 */
function handleBack() {
  navigateBackPlus()
}

/** 加载用车申请详情 */
async function getDetail() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getVehicleApply(id)
  } finally {
    toast.close()
  }
}

/** 编辑用车申请 */
function handleEdit() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-oa/vehicle/apply/form/index?id=${id}`,
  })
}

/** 删除用车申请草稿 */
async function handleDelete() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要删除该用车申请吗？',
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    await deleteVehicleApply(id)
    toast.success('删除成功')
    uni.$emit('oa:vehicle-apply:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交审批 */
async function handleSubmitApply() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要提交审批吗？',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitVehicleApply(id)
    toast.success('提交成功')
    uni.$emit('oa:vehicle-apply:reload')
    delay(handleBack)
  } finally {
    submitting.value = false
  }
}

/** 取消申请 */
async function handleCancel() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确定要取消该用车申请吗？',
    })
  } catch {
    return
  }
  cancelling.value = true
  try {
    await cancelVehicleApply(id)
    toast.success('取消成功')
    uni.$emit('oa:vehicle-apply:reload')
    getDetail()
  } finally {
    cancelling.value = false
  }
}

/** 发起还车：跳还车申请表单并带入用车申请 */
function handleReturn() {
  const id = parseId(props.id)
  if (!id) {
    return
  }
  uni.navigateTo({
    url: `/pages-oa/vehicle/return/form/index?applyId=${id}`,
  })
}

/** 查看审批进度 */
function handleViewProcess() {
  uni.navigateTo({
    url: `/pages-bpm/process-instance/detail/index?id=${detailData.value?.processInstanceId}`,
  })
}

/** 初始化 */
onMounted(() => {
  uni.$on('oa:vehicle-apply:reload', getDetail)
  getDetail()
})

/** 卸载 */
onUnload(() => {
  uni.$off('oa:vehicle-apply:reload', getDetail)
})
</script>

<template>
  <view class="yd-page-container pb-160rpx">
    <!-- 导航栏 -->
    <wd-navbar
      title="用车申请详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <view>
      <wd-cell-group border>
        <wd-cell title="申请单号" :value="detailData?.no" />
        <wd-cell title="审批状态">
          <text v-if="detailData?.status === BpmProcessInstanceStatus.NOT_START" class="text-28rpx text-[#999]">未提交</text>
          <dict-tag v-else-if="detailData" :type="DICT_TYPE.BPM_PROCESS_INSTANCE_STATUS" :value="detailData.status" />
        </wd-cell>
        <wd-cell title="还车状态">
          <dict-tag v-if="detailData" :type="DICT_TYPE.OA_VEHICLE_RETURN_STATUS" :value="detailData.returnStatus" />
        </wd-cell>
        <wd-cell title="车牌号" :value="detailData?.vehicleNo" />
        <wd-cell title="预计出车时间" :value="formatDateTime(detailData?.startTime)" />
        <wd-cell title="预计回车时间" :value="formatDateTime(detailData?.endTime)" />
        <wd-cell title="出车地点" :value="detailData?.startLocation" />
        <wd-cell title="预计回车地点" :value="detailData?.endLocation" />
        <wd-cell title="随行人" :value="detailData?.passenger" />
        <wd-cell title="申请人" :value="detailData?.userName" />
        <wd-cell title="申请部门" :value="detailData?.deptName" />
        <wd-cell title="备注" :value="detailData?.remark" />
        <wd-cell title="申请时间" :value="formatDateTime(detailData?.createTime)" />
      </wd-cell-group>

      <!-- 用车事由 -->
      <view class="mt-20rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-8rpx text-26rpx text-[#999]">
          用车事由
        </view>
        <view v-if="detailData?.reason" class="whitespace-pre-wrap text-28rpx text-[#333]">
          {{ detailData.reason }}
        </view>
        <view v-else class="text-28rpx text-[#999]">
          暂无事由
        </view>
      </view>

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
    <view v-if="detailData?.processInstanceId || showActions" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <template v-if="detailData?.status === BpmProcessInstanceStatus.NOT_START">
          <wd-button
            v-if="hasAccessByCodes(['oa:vehicle-apply:update'])"
            class="flex-1" type="warning" @click="handleEdit"
          >
            编辑
          </wd-button>
          <wd-button
            v-if="hasAccessByCodes(['oa:vehicle-apply:delete'])"
            class="flex-1" type="danger" :loading="deleting" @click="handleDelete"
          >
            删除
          </wd-button>
          <wd-button
            v-if="hasAccessByCodes(['oa:vehicle-apply:create'])"
            class="flex-1" type="primary" :loading="submitting" @click="handleSubmitApply"
          >
            提交审批
          </wd-button>
        </template>
        <wd-button
          v-if="detailData?.status === BpmProcessInstanceStatus.RUNNING && hasAccessByCodes(['oa:vehicle-apply:update'])"
          class="flex-1" type="danger" :loading="cancelling" @click="handleCancel"
        >
          取消申请
        </wd-button>
        <wd-button
          v-if="canReturn"
          class="flex-1" type="primary" @click="handleReturn"
        >
          发起还车
        </wd-button>
        <wd-button
          v-if="detailData?.processInstanceId"
          class="flex-1" type="primary" @click="handleViewProcess"
        >
          审批进度
        </wd-button>
      </view>
    </view>
  </view>
</template>
