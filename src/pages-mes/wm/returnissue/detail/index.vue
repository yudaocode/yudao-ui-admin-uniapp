<!-- 生产退料详情页 -->
<script lang="ts" setup>
import type { MesWmReturnIssueRespVO } from '@/api/mes/wm/return-issue'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import {
  cancelReturnIssue,
  deleteReturnIssue,
  getReturnIssue,
  submitReturnIssue,
} from '@/api/mes/wm/return-issue'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmReturnIssueStatusEnum } from '@/utils/constants'
import { formatDateTime } from '@/utils/date'

import ReturnIssueLineList from '../components/return-issue-line-list.vue'

const props = defineProps<{
  id?: number | string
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
const detailData = ref<MesWmReturnIssueRespVO>()
const currentId = computed(() => props.id ? props.id as number : undefined) // 当前详情编号
const deleting = ref(false)
const submitting = ref(false)
const canceling = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-return-issue:update'])
  && detailData.value?.status === MesWmReturnIssueStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-return-issue:delete'])
  && detailData.value?.status === MesWmReturnIssueStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:wm-return-issue:update'])
  && detailData.value?.status === MesWmReturnIssueStatusEnum.PREPARE
))
const canQualityConfirmed = computed(() => (
  detailData.value?.status === MesWmReturnIssueStatusEnum.CONFIRMED
))
const canStockApproving = computed(() => (
  hasAccessByCodes(['mes:wm-return-issue:update'])
  && detailData.value?.status === MesWmReturnIssueStatusEnum.APPROVING
))
const canFinishApproved = computed(() => (
  hasAccessByCodes(['mes:wm-return-issue:finish'])
  && detailData.value?.status === MesWmReturnIssueStatusEnum.APPROVED
))
const canCancelActive = computed(() => (
  hasAccessByCodes(['mes:wm-return-issue:update'])
  && (
    detailData.value?.status === MesWmReturnIssueStatusEnum.CONFIRMED
    || detailData.value?.status === MesWmReturnIssueStatusEnum.APPROVING
    || detailData.value?.status === MesWmReturnIssueStatusEnum.APPROVED
  )
))
const hasFooter = computed(() => (
  canUpdatePrepare.value
  || canDeletePrepare.value
  || canSubmitPrepare.value
  || canQualityConfirmed.value
  || canStockApproving.value
  || canFinishApproved.value
  || canCancelActive.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/returnissue/index')
}

/** 加载生产退料详情 */
async function getDetail() {
  if (!currentId.value || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getReturnIssue(currentId.value)
  } finally {
    toast.close()
  }
}

/** 编辑生产退料 */
function handleEdit() {
  uni.navigateTo({
    url: `/pages-mes/wm/returnissue/form/index?id=${currentId.value}`,
  })
}

/** 执行上架 */
function handleStock() {
  uni.navigateTo({
    url: `/pages-mes/wm/returnissue/form/index?id=${currentId.value}&mode=stock`,
  })
}

/** 执行退料 */
function handleFinish() {
  uni.navigateTo({
    url: `/pages-mes/wm/returnissue/form/index?id=${currentId.value}&mode=finish`,
  })
}

/** 质检提示 */
function handleQualityHint() {
  dialog.alert({
    title: '执行质检',
    msg: '请前往【质量管理 - 退货检验（RQC）】中进行退料检验操作。',
  })
}

/** 删除生产退料 */
async function handleDelete() {
  if (!currentId.value || !detailData.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: `确定要删除「${detailData.value.code || detailData.value.name || detailData.value.id}」吗？`,
    })
  } catch {
    return
  }
  deleting.value = true
  try {
    // 发起删除
    await deleteReturnIssue(currentId.value)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:returnissue:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交生产退料单 */
async function handleSubmitIssue() {
  if (!currentId.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该退料单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitReturnIssue(currentId.value)
    toast.success('提交成功')
    // 通知列表刷新
    uni.$emit('mes:wm:returnissue:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 取消生产退料单 */
async function handleCancelIssue() {
  if (!currentId.value) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认取消该生产退料单？取消后不可恢复。',
    })
  } catch {
    return
  }
  canceling.value = true
  try {
    await cancelReturnIssue(currentId.value)
    toast.success('取消成功')
    // 通知列表刷新
    uni.$emit('mes:wm:returnissue:reload')
    await getDetail()
  } finally {
    canceling.value = false
  }
}

/** 初始化 */
onShow(() => {
  getDetail()
})
</script>

<template>
  <view class="yd-page-container">
    <!-- 导航栏 -->
    <wd-navbar
      title="MES 生产退料详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="退料单编号" :value="detailData?.code || '-'" />
        <wd-cell title="退料单名称" :value="detailData?.name || '-'" />
        <wd-cell title="退料类型">
          <dict-tag v-if="detailData?.type != null" :type="DICT_TYPE.MES_WM_RETURN_ISSUE_TYPE" :value="detailData.type" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="生产工单" :value="detailData?.workOrderCode || '-'" />
        <wd-cell title="工作站" :value="detailData?.workstationName || '-'" />
        <wd-cell title="退料日期" :value="formatDateTime(detailData?.returnDate) || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_RETURN_ISSUE_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>

      <ReturnIssueLineList v-if="currentId" :issue-id="currentId" readonly />

      <view v-if="hasFooter" class="mx-24rpx mt-24rpx rounded-12rpx bg-white p-24rpx">
        <view class="mb-20rpx text-28rpx text-[#333] font-semibold">
          退料操作
        </view>
        <view class="flex flex-wrap gap-16rpx text-28rpx">
          <wd-button v-if="canUpdatePrepare" class="min-w-180rpx flex-1" type="warning" @click="handleEdit">
            编辑
          </wd-button>
          <wd-button v-if="canSubmitPrepare" class="min-w-180rpx flex-1" type="warning" :loading="submitting" @click="handleSubmitIssue">
            提交
          </wd-button>
          <wd-button v-if="canQualityConfirmed" class="min-w-180rpx flex-1" type="warning" @click="handleQualityHint">
            执行质检
          </wd-button>
          <wd-button v-if="canStockApproving" class="min-w-180rpx flex-1" type="success" @click="handleStock">
            执行上架
          </wd-button>
          <wd-button v-if="canFinishApproved" class="min-w-180rpx flex-1" type="success" @click="handleFinish">
            执行退料
          </wd-button>
          <wd-button v-if="canDeletePrepare" class="min-w-180rpx flex-1" type="danger" :loading="deleting" @click="handleDelete">
            删除
          </wd-button>
          <wd-button v-if="canCancelActive" class="min-w-180rpx flex-1" type="danger" :loading="canceling" @click="handleCancelIssue">
            取消
          </wd-button>
        </view>
      </view>
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button v-if="canUpdatePrepare" class="flex-1" type="warning" @click="handleEdit">
          编辑
        </wd-button>
        <wd-button v-if="canSubmitPrepare" class="flex-1" type="warning" :loading="submitting" @click="handleSubmitIssue">
          提交
        </wd-button>
        <wd-button v-if="canStockApproving" class="flex-1" type="success" @click="handleStock">
          执行上架
        </wd-button>
        <wd-button v-if="canFinishApproved" class="flex-1" type="success" @click="handleFinish">
          执行退料
        </wd-button>
      </view>
    </view>
  </view>
</template>
