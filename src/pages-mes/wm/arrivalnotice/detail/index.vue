<!-- 到货通知详情页 -->
<script lang="ts" setup>
import type { MesWmArrivalNoticeRespVO } from '@/api/mes/wm/arrival-notice'

import { onShow } from '@dcloudio/uni-app'
import { useDialog } from '@wot-ui/ui/components/wd-dialog'
import { useToast } from '@wot-ui/ui/components/wd-toast'
import { computed, ref } from 'vue'

import { deleteArrivalNotice, getArrivalNotice, submitArrivalNotice } from '@/api/mes/wm/arrival-notice'
import { useAccess } from '@/hooks/useAccess'
import { delay, navigateBackPlus } from '@/utils'
import { DICT_TYPE, MesWmArrivalNoticeStatusEnum } from '@/utils/constants'
import { formatDate, formatDateTime } from '@/utils/date'

import ArrivalNoticeLineList from '../components/arrival-notice-line-list.vue'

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
const detailData = ref<MesWmArrivalNoticeRespVO>()
const deleting = ref(false)
const submitting = ref(false)
const canUpdatePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-arrival-notice:update'])
  && detailData.value?.status === MesWmArrivalNoticeStatusEnum.PREPARE
))
const canDeletePrepare = computed(() => (
  hasAccessByCodes(['mes:wm-arrival-notice:delete'])
  && detailData.value?.status === MesWmArrivalNoticeStatusEnum.PREPARE
))
const canSubmitPrepare = computed(() => (
  hasAccessByCodes(['mes:wm-arrival-notice:update'])
  && detailData.value?.status === MesWmArrivalNoticeStatusEnum.PREPARE
))
const canPendingQc = computed(() => detailData.value?.status === MesWmArrivalNoticeStatusEnum.PENDING_QC)
const canPendingReceipt = computed(() => detailData.value?.status === MesWmArrivalNoticeStatusEnum.PENDING_RECEIPT)
const hasFooter = computed(() => (
  canUpdatePrepare.value
  || canDeletePrepare.value
  || canSubmitPrepare.value
  || canPendingQc.value
  || canPendingReceipt.value
))

/** 返回上一页 */
function handleBack() {
  navigateBackPlus('/pages-mes/wm/arrivalnotice/index')
}

/** 加载到货通知详情 */
async function getDetail() {
  if (!props.id || deleting.value) {
    return
  }
  try {
    toast.loading('加载中...')
    detailData.value = await getArrivalNotice(props.id as number)
  } finally {
    toast.close()
  }
}

/** 编辑到货通知 */
function handleEdit() {
  if (!props.id) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/wm/arrivalnotice/form/index?id=${props.id}`,
  })
}

/** 删除到货通知 */
async function handleDelete() {
  if (!props.id || !detailData.value) {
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
    await deleteArrivalNotice(props.id as number)
    toast.success('删除成功')
    // 通知列表刷新并返回
    uni.$emit('mes:wm:arrivalnotice:reload')
    delay(handleBack)
  } finally {
    deleting.value = false
  }
}

/** 提交到货通知单 */
async function handleSubmitNotice() {
  if (!props.id) {
    return
  }
  try {
    await dialog.confirm({
      title: '提示',
      msg: '确认提交该到货通知单？提交后将不能修改。',
    })
  } catch {
    return
  }
  submitting.value = true
  try {
    await submitArrivalNotice(props.id as number)
    toast.success('提交成功')
    uni.$emit('mes:wm:arrivalnotice:reload')
    await getDetail()
  } finally {
    submitting.value = false
  }
}

/** 执行质检 */
function handlePendingQc() {
  if (!detailData.value?.code) {
    return
  }
  uni.navigateTo({
    url: `/pages-mes/qc/pendinginspect/index?sourceDocCode=${encodeURIComponent(detailData.value.code)}&qcType=1`,
  })
}

/** 执行入库 */
function handlePendingReceipt() {
  if (!props.id) {
    return
  }
  uni.navigateTo({ url: `/pages-mes/wm/itemreceipt/form/index?noticeId=${props.id}` })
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
      title="MES 到货通知详情"
      left-arrow placeholder safe-area-inset-top fixed
      @click-left="handleBack"
    />

    <!-- 详情内容 -->
    <scroll-view class="min-h-0 flex-1" scroll-y scroll-with-animation>
      <wd-cell-group border>
        <wd-cell title="通知单编号" :value="detailData?.code || '-'" />
        <wd-cell title="通知单名称" :value="detailData?.name || '-'" />
        <wd-cell title="采购订单编号" :value="detailData?.purchaseOrderCode || '-'" />
        <wd-cell title="供应商编码" :value="detailData?.vendorCode || '-'" />
        <wd-cell title="供应商名称" :value="detailData?.vendorName || '-'" />
        <wd-cell title="到货日期" :value="formatDate(detailData?.arrivalDate) || '-'" />
        <wd-cell title="联系人" :value="detailData?.contactName || '-'" />
        <wd-cell title="联系方式" :value="detailData?.contactTelephone || '-'" />
        <wd-cell title="单据状态">
          <dict-tag v-if="detailData?.status != null" :type="DICT_TYPE.MES_WM_ARRIVAL_NOTICE_STATUS" :value="detailData.status" />
          <text v-else>-</text>
        </wd-cell>
        <wd-cell title="备注" :value="detailData?.remark || '-'" />
        <wd-cell title="创建时间" :value="formatDateTime(detailData?.createTime) || '-'" />
      </wd-cell-group>
      <ArrivalNoticeLineList v-if="detailData?.id" :notice-id="detailData.id" readonly />
      <view class="h-180rpx" />
    </scroll-view>

    <!-- 底部操作 -->
    <view v-if="hasFooter" class="yd-detail-footer">
      <view class="yd-detail-footer-actions">
        <wd-button
          v-if="canUpdatePrepare"
          class="flex-1"
          type="warning"
          @click="handleEdit"
        >
          编辑
        </wd-button>
        <wd-button
          v-if="canSubmitPrepare"
          class="flex-1"
          type="warning"
          :loading="submitting" @click="handleSubmitNotice"
        >
          提交
        </wd-button>
        <wd-button
          v-if="canPendingQc"
          class="flex-1"
          type="warning"
          @click="handlePendingQc"
        >
          执行质检
        </wd-button>
        <wd-button
          v-if="canPendingReceipt"
          class="flex-1"
          type="success"
          @click="handlePendingReceipt"
        >
          执行入库
        </wd-button>
        <wd-button
          v-if="canDeletePrepare"
          class="flex-1"
          type="danger"
          :loading="deleting" @click="handleDelete"
        >
          删除
        </wd-button>
      </view>
    </view>
  </view>
</template>
